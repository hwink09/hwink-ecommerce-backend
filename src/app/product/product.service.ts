import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import {
  DataSource,
  EntityManager,
  In,
  IsNull,
  Not,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import {
  priceWithModifiers,
  resolveProductListingPrice,
  resolveProductStockQuantity,
  resolveVariantUnitPrice,
  toMinorUnits,
} from '../../shared/utils/product-price.util';
import { Category } from '../category/entities/category.entity';
import {
  CreateProductAttributeDto,
  CreateProductDto,
  CreateProductOptionDto,
  CreateProductVariantDto,
} from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductAttribute } from './entities/product-attribute.entity';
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
    this.validateVariantStructure(dto);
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

    const saved = await this.productTransaction(async (manager) => {
      const { options, variants, attributes, ...productPayload } = dto;
      const hasVariants = (variants?.length ?? 0) > 0;

      const product = await manager.save(
        Product,
        manager.create(Product, { ...productPayload, hasVariants }),
      );

      if (hasVariants) {
        await this.persistVariantStructure(
          manager,
          product.id,
          product.price,
          options ?? [],
          variants ?? [],
        );
      }

      if (attributes !== undefined) {
        await this.replaceProductAttributes(manager, product.id, attributes);
      }

      return product;
    });

    return this.findOne(saved.id, 'admin');
  }

  async findOne(id: string, scope: 'public' | 'admin' = 'public') {
    const product = await this.productRepository.findOne({
      where: scope === 'admin' ? { id } : { id, isActive: true },
      relations: {
        category: true,
        attributes: true,
        options: {
          values: true,
        },
        variants: {
          optionValues: {
            optionValue: {
              option: true,
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    }

    if (scope === 'public') {
      product.variants = (product.variants ?? []).filter(
        (variant) => variant.isActive,
      );
    }
    return this.toProductDetail(product);
  }

  // Tăng lượt xem của sản phẩm đang hoạt động.
  async incrementView(id: string): Promise<void> {
    try {
      await this.productRepository.increment(
        {
          id,
          isActive: true,
          deletedAt: IsNull(),
        },
        'viewCount',
        1,
      );
    } catch (error) {
      this.logger.error({
        msg: 'product.view.increment_failed',
        id,
        err: error,
      });
    }
  }

  // Lấy thông tin giá bán và tồn kho của sản phẩm.
  async findPricing(id: string) {
    const product = await this.productRepository.findOne({
      where: { id, isActive: true },
      relations: {
        variants: {
          optionValues: {
            optionValue: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    }

    const variantPricing = (product.variants ?? [])
      .filter((variant) => variant.isActive)
      .map((variant) => ({
        id: variant.id,
        price: resolveVariantUnitPrice(product, variant),
        compareAtPrice: variant.compareAtPrice,
        stockQuantity: variant.stockQuantity,
        isActive: variant.isActive,
      }));

    const cheapestVariant = [...variantPricing].sort(
      (a, b) => a.price - b.price || a.id.localeCompare(b.id),
    )[0];

    const summary = this.getPriceAndStock(product);
    return {
      ...summary,
      hasVariants: product.hasVariants,
      price: summary.displayPrice,
      compareAtPrice: product.hasVariants
        ? (cheapestVariant?.compareAtPrice ?? null)
        : product.compareAtPrice,
      stockQuantity: summary.availableStockQuantity,
      variantPricing,
    };
  }

  // Cập nhật thông tin, cấu trúc biến thể và thuộc tính sản phẩm.
  async update(id: string, dto: UpdateProductDto) {
    this.validateVariantStructure(dto, true);

    const requiredFields = [
      'categoryId',
      'name',
      'slug',
      'sku',
      'price',
      'stockQuantity',
      'isActive',
      'isFeatured',
    ] as const;

    if (requiredFields.some((field) => dto[field] === null)) {
      throw new BadRequestException(ERROR_MESSAGES.product.invalidUpdateData);
    }

    await this.productTransaction(async (manager) => {
      const product = await manager.findOne(Product, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!product) {
        throw new NotFoundException(ERROR_MESSAGES.product.notFound);
      }

      const { options, variants, attributes, ...productPayload } = dto;

      if (dto.slug !== undefined && dto.slug !== product.slug) {
        const existingSlug = await manager.findOne(Product, {
          where: { slug: dto.slug, id: Not(id) },
          withDeleted: true,
        });

        if (existingSlug) {
          throw new ConflictException(ERROR_MESSAGES.product.slugExists);
        }
      }

      if (dto.sku !== undefined && dto.sku !== product.sku) {
        const existingSku = await manager.findOne(Product, {
          where: { sku: dto.sku, id: Not(id) },
          withDeleted: true,
        });

        if (existingSku) {
          throw new ConflictException(ERROR_MESSAGES.product.skuExists);
        }
      }

      if (
        dto.categoryId !== undefined &&
        dto.categoryId !== product.categoryId
      ) {
        const category = await manager.findOne(Category, {
          where: { id: dto.categoryId },
        });

        if (!category) {
          throw new BadRequestException(
            ERROR_MESSAGES.product.categoryNotFound,
          );
        }
      }

      const shouldReplaceVariants =
        options !== undefined && variants !== undefined;

      const basePrice = productPayload.price ?? product.price;

      if (shouldReplaceVariants) {
        if (
          product.hasVariants &&
          variants.length === 0 &&
          dto.stockQuantity === undefined
        ) {
          throw new BadRequestException(ERROR_MESSAGES.product.stockRequired);
        }
        // TODO: Kiểm tra các tham chiếu khi tích hợp Cart và Order.
        await this.cleanupVariantStructure(manager, id);

        await this.persistVariantStructure(
          manager,
          id,
          basePrice,
          options,
          variants,
        );
      } else if (
        product.hasVariants &&
        productPayload.price !== undefined &&
        productPayload.price !== product.price
      ) {
        const inheritedVariants = await manager.find(ProductVariant, {
          where: {
            productId: id,
            price: IsNull(),
          },
          relations: {
            optionValues: {
              optionValue: true,
            },
          },
        });

        for (const variant of inheritedVariants) {
          const finalPrice = resolveVariantUnitPrice(
            { price: basePrice },
            variant,
          );

          if (!Number.isFinite(finalPrice) || finalPrice < 0) {
            throw new BadRequestException(
              ERROR_MESSAGES.variant.invalidPrice(variant.sku),
            );
          }
        }
      }

      const payload = {
        ...productPayload,
        ...(shouldReplaceVariants ? { hasVariants: variants.length > 0 } : {}),
      };

      if (Object.values(payload).some((value) => value !== undefined)) {
        await manager.update(Product, id, payload);
      }

      if (attributes !== undefined) {
        await this.replaceProductAttributes(manager, id, attributes);
      }
    });

    return this.findOne(id, 'admin');
  }

  async remove(id: string) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    await this.productRepository.softDelete(id);
    return { success: true };
  }

  private async productTransaction<T>(
    work: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.dataSource.transaction(work);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        'code' in error.driverError &&
        error.driverError.code === '23505'
      ) {
        throw new ConflictException(ERROR_MESSAGES.product.duplicateData);
      }
      throw error;
    }
  }

  private validateVariantStructure(
    { options, variants }: UpdateProductDto,
    isUpdate = false,
  ) {
    if (options === null || variants === null) {
      throw new BadRequestException(
        ERROR_MESSAGES.product.variantStructureNull,
      );
    }
    if (isUpdate && (options === undefined) !== (variants === undefined)) {
      throw new BadRequestException(
        ERROR_MESSAGES.product.variantStructureIncomplete,
      );
    }
    if (variants?.length && !options?.length) {
      throw new BadRequestException(ERROR_MESSAGES.product.optionsRequired);
    }
    if (options?.length && !variants?.length) {
      throw new BadRequestException(ERROR_MESSAGES.product.variantsRequired);
    }
  }

  // Xóa toàn bộ cấu trúc biến thể hiện tại của sản phẩm.
  private async cleanupVariantStructure(
    manager: EntityManager,
    productId: string,
  ): Promise<void> {
    await manager.delete(ProductVariant, { productId });
    await manager.delete(ProductOption, { productId });
  }

  // Lưu cấu trúc tùy chọn, giá trị tùy chọn và biến thể sản phẩm.
  private async persistVariantStructure(
    manager: EntityManager,
    productId: string,
    basePrice: number,
    options: CreateProductOptionDto[],
    variants: CreateProductVariantDto[],
  ) {
    if (!variants.length) return;

    const skus = variants.map((variant) => variant.sku);

    if (new Set(skus).size !== skus.length) {
      throw new BadRequestException(ERROR_MESSAGES.variant.duplicateSku);
    }

    const existingVariant = await manager.findOne(ProductVariant, {
      select: { sku: true },
      where: { sku: In(skus) },
    });
    if (existingVariant) {
      throw new ConflictException(
        ERROR_MESSAGES.variant.skuExists(existingVariant.sku),
      );
    }

    const lookup = new Map<
      string,
      Map<string, { id: string; priceModifier: number }>
    >();

    // Lưu các tùy chọn và giá trị tùy chọn
    for (let i = 0; i < options.length; i++) {
      const option = options[i];

      if (lookup.has(option.name)) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.duplicateOptionName(option.name),
        );
      }

      const savedOption = await manager.save(
        ProductOption,
        manager.create(ProductOption, {
          productId,
          name: option.name,
          type: option.type ?? 'text',
          displayOrder: option.displayOrder ?? i,
        }),
      );

      const valueMap = new Map<string, { id: string; priceModifier: number }>();

      for (let j = 0; j < option.values.length; j++) {
        const value = option.values[j];

        if (valueMap.has(value.value)) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.duplicateOptionValue(
              option.name,
              value.value,
            ),
          );
        }

        const savedValue = await manager.save(
          ProductOptionValue,
          manager.create(ProductOptionValue, {
            optionId: savedOption.id,
            value: value.value,
            label: value.label,
            priceModifier:
              value.priceModifier === undefined ? 0 : value.priceModifier,
            displayOrder: value.displayOrder ?? j,
            metadata: value.metadata ?? null,
          }),
        );

        valueMap.set(value.value, {
          id: savedValue.id,
          priceModifier: savedValue.priceModifier ?? 0,
        });
      }

      lookup.set(option.name, valueMap);
    }

    const combinations = new Set<string>();

    // Kiểm tra và lưu các biến thể
    for (const variant of variants) {
      const optionValueIds: string[] = [];
      const selectedOptions = new Set<string>();

      let modifierUnits = 0n;

      for (const ref of variant.optionValues) {
        const valueMap = lookup.get(ref.option);

        if (!valueMap) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.unknownOption(variant.sku, ref.option),
          );
        }

        const optionValue = valueMap.get(ref.value);

        if (!optionValue) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.unknownValue(
              variant.sku,
              ref.option,
              ref.value,
            ),
          );
        }

        if (selectedOptions.has(ref.option)) {
          throw new BadRequestException(
            ERROR_MESSAGES.variant.duplicateOption(variant.sku, ref.option),
          );
        }

        selectedOptions.add(ref.option);
        optionValueIds.push(optionValue.id);
        modifierUnits += toMinorUnits(optionValue.priceModifier);
      }

      if (selectedOptions.size !== options.length) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.invalidSelection(variant.sku),
        );
      }

      const combinationKey = [...optionValueIds].sort().join('|');

      if (combinations.has(combinationKey)) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.duplicateCombination(variant.sku),
        );
      }

      combinations.add(combinationKey);

      const finalPrice =
        variant.price ?? priceWithModifiers(basePrice, modifierUnits);

      if (!Number.isFinite(finalPrice) || finalPrice < 0) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.invalidPrice(variant.sku),
        );
      }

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

      const links = optionValueIds.map((optionValueId) =>
        manager.create(VariantOptionValue, {
          variantId: savedVariant.id,
          optionValueId,
        }),
      );

      await manager.save(VariantOptionValue, links);
    }
  }

  // Thay thế danh sách thuộc tính của sản phẩm.
  private async replaceProductAttributes(
    manager: EntityManager,
    productId: string,
    rows: CreateProductAttributeDto[],
  ) {
    if (!Array.isArray(rows)) {
      throw new BadRequestException(ERROR_MESSAGES.product.invalidAttributes);
    }

    const attributes = rows.map((row, index) => {
      const key = row.key.trim();
      const value = row.value.trim();

      if (!key || !value) {
        throw new BadRequestException(
          ERROR_MESSAGES.product.invalidAttribute(index + 1),
        );
      }

      return manager.create(ProductAttribute, {
        productId,
        key,
        value,
        group: row.group?.trim() || null,
        displayOrder: row.displayOrder ?? index,
        isFilterable: row.isFilterable ?? false,
      });
    });

    await manager.delete(ProductAttribute, { productId });

    if (attributes.length) {
      await manager.save(ProductAttribute, attributes);
    }
  }

  private getPriceAndStock(product: Product) {
    return {
      basePrice: product.price,
      displayPrice: resolveProductListingPrice(product),
      productStockQuantity: product.stockQuantity,
      availableStockQuantity: resolveProductStockQuantity(product),
    };
  }

  // Chuẩn hóa dữ liệu trả về khi lấy chi tiết sản phẩm.
  private toProductDetail(product: Product) {
    const options = [...(product.options ?? [])]
      .sort(
        (a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id),
      )
      .map((option) => ({
        id: option.id,
        name: option.name,
        type: option.type,
        displayOrder: option.displayOrder,
        values: [...(option.values ?? [])]
          .sort(
            (a, b) =>
              a.displayOrder - b.displayOrder || a.id.localeCompare(b.id),
          )
          .map((value) => ({
            id: value.id,
            value: value.value,
            label: value.label,
            priceModifier: value.priceModifier,
            displayOrder: value.displayOrder,
            metadata: value.metadata,
          })),
      }));

    const variants = (product.variants ?? []).map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      barcode: variant.barcode,
      price: resolveVariantUnitPrice(product, variant),
      priceOverride: variant.price,
      compareAtPrice: variant.compareAtPrice,
      stockQuantity: variant.stockQuantity,
      lowStockThreshold: variant.lowStockThreshold,
      weight: variant.weight,
      slug: variant.slug,
      imageUrl: variant.imageUrl,
      isActive: variant.isActive,
      optionValues: (variant.optionValues ?? []).map((link) => ({
        option: link.optionValue.option.name,
        value: link.optionValue.value,
        label: link.optionValue.label,
      })),
    }));

    const attributes = [...(product.attributes ?? [])]
      .sort(
        (a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id),
      )
      .map((attribute) => ({
        id: attribute.id,
        key: attribute.key,
        value: attribute.value,
        group: attribute.group,
        displayOrder: attribute.displayOrder,
        isFilterable: attribute.isFilterable,
      }));

    return {
      id: product.id,
      categoryId: product.categoryId,
      category: product.category,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      shortDescription: product.shortDescription,
      description: product.description,
      ...this.getPriceAndStock(product),
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stockQuantity: product.stockQuantity,
      weight: product.weight,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      hasVariants: product.hasVariants,
      viewCount: product.viewCount,
      ratingAverage: product.ratingAverage,
      reviewCount: product.reviewCount,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      deletedAt: product.deletedAt,
      options,
      variants,
      attributes,
    };
  }
}
