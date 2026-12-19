import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
import {
  apiBadRequest,
  apiConflict,
  apiNotFound,
} from '../../shared/helpers/api-i18n';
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
      throw new ConflictException('Slug sản phẩm đã tồn tại.');
    }

    const existingSku = await this.productRepository.findOne({
      where: { sku: dto.sku },
    });

    if (existingSku) {
      throw new ConflictException('SKU sản phẩm đã tồn tại.');
    }

    const category = await this.categoryRepository.findOne({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new BadRequestException('Danh mục sản phẩm không tồn tại.');
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const { options, variants, ...productPayload } = dto;
      const hasVariants = (variants?.length ?? 0) > 0;

      if (hasVariants && !options?.length) {
        throw new BadRequestException('Sản phẩm có biến thể phải có option.');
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

    if (!product) apiNotFound('Không tìm thấy sản phẩm.');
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
    if (!product) apiNotFound('Không tìm thấy sản phẩm');

    return {
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stockQuantity: product.stockQuantity,
    };
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) apiNotFound('Không tìm thấy sản phẩm');

    if (dto.slug) {
      const dup = await this.productRepository.findOne({
        where: { slug: dto.slug, id: Not(id) },
      });
      if (dup) apiConflict('Slug sản phẩm đã tồn tại');
    }

    if (dto.sku) {
      const dup = await this.productRepository.findOne({
        where: { sku: dto.sku, id: Not(id) },
      });
      if (dup) apiConflict('SKU sản phẩm đã tồn tại');
    }

    if (dto.categoryId) {
      const category = await this.productRepository.findOne({
        where: { id: dto.categoryId },
      });
      if (!category) apiBadRequest('Danh mục không tồn tại');
    }

    await this.productRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) apiNotFound('Không tìm thấy sản phẩm');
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
      throw new BadRequestException('Các biến thể có SKU trùng nhau.');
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
            `Biến thể "${variant.sku}" tham chiếu đến option không tồn tại: "${ref.option}".`,
          );
        }

        const optionValueId = valueMap.get(ref.value);
        if (!optionValueId) {
          throw new BadRequestException(
            `Biến thể "${variant.sku}" tham chiếu đến value không tồn tại: "${ref.value}".`,
          );
        }

        if (optionsSeen.has(ref.option)) {
          throw new BadRequestException(
            `Biến thể "${variant.sku}" tham chiếu đến option "${ref.option}" nhiều lần.`,
          );
        }
        optionsSeen.add(ref.option);
        optionValueIds.push(optionValueId);
      }

      if (optionsSeen.size !== options.length) {
        throw new BadRequestException(
          `Biến thể "${variant.sku}" phải chọn đúng một value cho mỗi option.`,
        );
      }

      const comboKey = [...optionValueIds].sort().join('|');
      if (comboSeen.has(comboKey)) {
        throw new BadRequestException(
          `Các biến thể có cùng một tổ hợp option-value: "${variant.sku}".`,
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
