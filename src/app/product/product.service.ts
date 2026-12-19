import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { Category } from '../category/entities/category.entity';
import {
  CreateProductDto,
  CreateProductOptionDto,
  CreateProductVariantDto,
} from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductOptionValue } from './entities/product-option-value.entity';
import { ProductOption } from './entities/product-option.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';
import { VariantOptionValue } from './entities/variant-option-value.entity';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly dataSource: DataSource,

    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductService.name);
  }

  async create(dto: CreateProductDto) {
    const existingSlug = await this.productRepository.findOne({
      where: { slug: dto.slug },
    });

    if (existingSlug) {
      throw new ConflictException(ERROR_MESSAGES.product.slugExists);
    }

    const existingSku = await this.productRepository.findOne({
      where: { sku: dto.sku },
    });

    if (existingSku) {
      throw new ConflictException(ERROR_MESSAGES.product.skuExists);
    }

    const category = await this.categoryRepository.findOne({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new BadRequestException(ERROR_MESSAGES.product.categoryNotFound);
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const { options, variants, ...productPayload } = dto;
      const hasVariants = (variants?.length ?? 0) > 0;

      if (hasVariants && !options?.length) {
        throw new BadRequestException(ERROR_MESSAGES.product.optionsRequired);
      }

      const product = await manager.save(
        Product,
        manager.create(Product, { ...productPayload, hasVariants }),
      );

      if (hasVariants) {
        await this.persistVariantStructure(
          manager,
          product.id,
          options ?? [],
          variants ?? [],
        );
      }

      return product;
    });

    return this.findOne(saved.id);
  }

  async findOne(id: string) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { category: true },
    });

    if (!product) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    return product;
  }

  async incrementView(id: string) {
    try {
      await this.productRepository.increment({ id }, 'viewCount', 1);
    } catch (error) {
      this.logger.error({
        msg: 'product.view.increment_failed',
        id,
        err: error as Error,
      });
    }
  }

  async findPricing(id: string) {
    const product = await this.productRepository.findOne({
      where: { id },
      select: {
        id: true,
        price: true,
        compareAtPrice: true,
        stockQuantity: true,
      },
    });
    if (!product) throw new NotFoundException(ERROR_MESSAGES.product.notFound);

    return {
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stockQuantity: product.stockQuantity,
    };
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) throw new NotFoundException(ERROR_MESSAGES.product.notFound);

    if (dto.slug) {
      const dup = await this.productRepository.findOne({
        where: { slug: dto.slug, id: Not(id) },
      });
      if (dup) throw new ConflictException(ERROR_MESSAGES.product.slugExists);
    }

    if (dto.sku) {
      const dup = await this.productRepository.findOne({
        where: { sku: dto.sku, id: Not(id) },
      });
      if (dup) throw new ConflictException(ERROR_MESSAGES.product.skuExists);
    }

    if (dto.categoryId) {
      const category = await this.productRepository.findOne({
        where: { id: dto.categoryId },
      });
      if (!category)
        throw new BadRequestException(ERROR_MESSAGES.product.categoryNotFound);
    }

    await this.productRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    await this.productRepository.softDelete(id);
    return { success: true };
  }

  private async persistVariantStructure(
    manager: EntityManager,
    productId: string,
    options: CreateProductOptionDto[],
    variants: CreateProductVariantDto[],
  ) {
    const lookup = new Map<string, Map<string, string>>();

    for (let i = 0; i < options.length; i++) {
      const opt = options[i];

      const saveOpt = await manager.save(
        ProductOption,
        manager.create(ProductOption, {
          productId,
          name: opt.name,
          type: opt.type ?? 'text',
          displayOrder: opt.displayOrder ?? i,
        }),
      );

      const valueMap = new Map<string, string>();

      for (let j = 0; j < opt.values.length; j++) {
        const val = opt.values[j];

        const saveVal = await manager.save(
          ProductOptionValue,
          manager.create(ProductOptionValue, {
            optionId: saveOpt.id,
            value: val.value,
            label: val.label,
            priceModifier: val.priceModifier ?? 0,
            displayOrder: val.displayOrder ?? j,
            metadata: val.metadata ?? null,
          }),
        );

        valueMap.set(val.value, saveVal.id);
      }

      lookup.set(opt.name, valueMap);
    }

    const skus = variants.map((v) => v.sku);
    if (new Set(skus).size !== skus.length) {
      throw new BadRequestException(ERROR_MESSAGES.variant.duplicateSku);
    }

    const comboSeen = new Set<string>();

    for (const variant of variants) {
      const savedVariant = await manager.save(
        ProductVariant,
        manager.create(ProductVariant, {
          productId,
          sku: variant.sku,
          price: variant.price ?? null,
          compareAtPrice: variant.compareAtPrice ?? null,
          stockQuantity: variant.stockQuantity ?? 0,
          weight: variant.weight ?? null,
          slug: variant.slug ?? null,
          imageUrl: variant.imageUrl ?? null,
          isActive: variant.isActive ?? true,
        }),
      );

      const optionValueIds: string[] = [];
      const optionsSeen = new Set<string>();

      for (const ref of variant.optionValues) {
        const valueMap = lookup.get(ref.option);
        if (!valueMap) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.unknownOption(variant.sku, ref.option),
          );
        }

        const optionValueId = valueMap.get(ref.value);
        if (!optionValueId) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.unknownValue(
              variant.sku,
              ref.option,
              ref.value,
            ),
          );
        }

        if (optionsSeen.has(ref.option)) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.duplicateOption(variant.sku, ref.option),
          );
        }
        optionsSeen.add(ref.option);
        optionValueIds.push(optionValueId);
      }

      if (optionsSeen.size !== options.length) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.invalidSelection(variant.sku),
        );
      }

      const comboKey = [...optionValueIds].sort().join('|');
      if (comboSeen.has(comboKey)) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.duplicateCombination(variant.sku),
        );
      }
      comboSeen.add(comboKey);

      for (const optionValueId of optionValueIds) { 
        await manager.save(
          VariantOptionValue,
          manager.create(VariantOptionValue, {
            variantId: savedVariant.id,
            optionValueId,
          })
        )

      }
    }
  }
}
