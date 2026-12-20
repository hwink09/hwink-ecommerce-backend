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
    private readonly productRepo: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    private readonly dataSource: DataSource,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductService.name);
  }

  async create(dto: CreateProductDto) {
    this.validateVariantStructure(dto);

    const { options, variants, attributes, ...payload } = dto;

    if (await this.productRepo.existsBy({ slug: dto.slug })) {
      throw new ConflictException(ERROR_MESSAGES.product.slugExists);
    }

    if (await this.productRepo.existsBy({ sku: dto.sku })) {
      throw new ConflictException(ERROR_MESSAGES.product.skuExists);
    }

    if (!(await this.categoryRepo.existsBy({ id: dto.categoryId }))) {
      throw new BadRequestException(ERROR_MESSAGES.product.categoryNotFound);
    }

    const id = await this.transaction(async (manager) => {
      const product = await manager.save(
        Product,
        manager.create(Product, {
          ...payload,
          hasVariants: Boolean(variants?.length),
        }),
      );

      if (variants?.length) {
        await this.saveVariantStructure(
          manager,
          product.id,
          product.price,
          options ?? [],
          variants,
        );
      }

      if (attributes !== undefined) {
        await this.replaceAttributes(manager, product.id, attributes);
      }

      return product.id;
    });

    return this.findOne(id, 'admin');
  }

  async findOne(id: string, scope: 'public' | 'admin' = 'public') {
    const product = await this.productRepo.findOne({
      where: scope === 'admin' ? { id } : { id, isActive: true },
      relations: {
        category: true,
        attributes: true,
        options: { values: true },
        variants: { optionValues: { optionValue: { option: true } } },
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
      await this.productRepo.increment(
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
    const product = await this.productRepo.findOne({
      where: { id, isActive: true },
      relations: {
        variants: { optionValues: { optionValue: true } },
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

    // Bảo vệ cả các lời gọi Service không đi qua DTO validation.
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

    await this.transaction(async (manager) => {
      const product = await manager.findOne(Product, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!product) {
        throw new NotFoundException(ERROR_MESSAGES.product.notFound);
      }

      const { options, variants, attributes, ...payload } = dto;

      if (dto.slug !== undefined && dto.slug !== product.slug) {
        if (
          await manager.exists(Product, {
            where: { slug: dto.slug, id: Not(id) },
            withDeleted: true,
          })
        ) {
          throw new ConflictException(ERROR_MESSAGES.product.slugExists);
        }
      }

      if (dto.sku !== undefined && dto.sku !== product.sku) {
        if (
          await manager.exists(Product, {
            where: { sku: dto.sku, id: Not(id) },
            withDeleted: true,
          })
        ) {
          throw new ConflictException(ERROR_MESSAGES.product.skuExists);
        }
      }

      if (
        dto.categoryId !== undefined &&
        dto.categoryId !== product.categoryId
      ) {
        if (!(await manager.existsBy(Category, { id: dto.categoryId }))) {
          throw new BadRequestException(
            ERROR_MESSAGES.product.categoryNotFound,
          );
        }
      }

      const replaceVariants = options !== undefined && variants !== undefined;
      const basePrice = payload.price ?? product.price;

      if (replaceVariants) {
        if (
          product.hasVariants &&
          variants.length === 0 &&
          dto.stockQuantity === undefined
        ) {
          throw new BadRequestException(ERROR_MESSAGES.product.stockRequired);
        }

        // TODO: Kiểm tra các tham chiếu khi tích hợp Cart và Order.
        await this.deleteVariantStructure(manager, id);

        await this.saveVariantStructure(
          manager,
          id,
          basePrice,
          options,
          variants,
        );
      } else if (
        product.hasVariants &&
        payload.price !== undefined &&
        payload.price !== product.price
      ) {
        const inheritedVariants = await manager.find(ProductVariant, {
          where: {
            productId: id,
            price: IsNull(),
          },
          relations: { optionValues: { optionValue: true } },
        });

        for (const variant of inheritedVariants) {
          const finalPrice = resolveVariantUnitPrice(
            { price: basePrice },
            variant,
          );

          if (
            !Number.isFinite(finalPrice) ||
            finalPrice < 0 ||
            finalPrice > 1_000_000_000
          ) {
            throw new BadRequestException(
              ERROR_MESSAGES.variant.invalidPrice(variant.sku),
            );
          }
        }
      }

      const changes = {
        ...payload,
        ...(replaceVariants ? { hasVariants: variants.length > 0 } : {}),
      };

      if (Object.values(changes).some((value) => value !== undefined)) {
        await manager.update(Product, id, changes);
      }

      if (attributes !== undefined) {
        await this.replaceAttributes(manager, id, attributes);
      }
    });

    return this.findOne(id, 'admin');
  }

  async remove(id: string) {
    if (!(await this.productRepo.existsBy({ id }))) {
      throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    }

    await this.productRepo.softDelete(id);

    return { success: true };
  }

  private async transaction<T>(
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

  // Xóa variants và options cũ trước khi thay thế cấu trúc.
  private async deleteVariantStructure(
    manager: EntityManager,
    productId: string,
  ): Promise<void> {
    await manager.delete(ProductVariant, { productId });
    await manager.delete(ProductOption, { productId });
  }

  // Lưu options, kiểm tra tổ hợp và lưu biến thể.
  private async saveVariantStructure(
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

    const existing = await manager.findOne(ProductVariant, {
      select: { sku: true },
      where: { sku: In(skus) },
    });

    if (existing) {
      throw new ConflictException(
        ERROR_MESSAGES.variant.skuExists(existing.sku),
      );
    }

    const lookup = await this.saveOptions(manager, productId, options);
    const combinations = new Set<string>();

    // Kiểm tra và lưu các biến thể.
    for (const variant of variants) {
      const optionValueIds: string[] = [];
      const selectedOptions = new Set<string>();

      let modifiers = 0n;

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
        modifiers += toMinorUnits(optionValue.priceModifier ?? 0);
      }

      if (selectedOptions.size !== options.length) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.invalidSelection(variant.sku),
        );
      }

      const combination = [...optionValueIds].sort().join('|');

      if (combinations.has(combination)) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.duplicateCombination(variant.sku),
        );
      }

      combinations.add(combination);

      const finalPrice =
        variant.price ?? priceWithModifiers(basePrice, modifiers);

      if (
        !Number.isFinite(finalPrice) ||
        finalPrice < 0 ||
        finalPrice > 1_000_000_000
      ) {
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

  // Lưu options và tạo bảng tra cứu giá trị theo tên, giá trị.
  private async saveOptions(
    manager: EntityManager,
    productId: string,
    options: CreateProductOptionDto[],
  ) {
    const lookup = new Map<string, Map<string, ProductOptionValue>>();

    for (const [i, option] of options.entries()) {
      if (lookup.has(option.name)) {
        throw new BadRequestException(
          ERROR_MESSAGES.variant.duplicateOptionName(option.name),
        );
      }

      const saved = await manager.save(
        ProductOption,
        manager.create(ProductOption, {
          productId,
          name: option.name,
          type: option.type ?? 'text',
          displayOrder: option.displayOrder ?? i,
        }),
      );

      const values = new Map<string, ProductOptionValue>();

      for (const [j, value] of option.values.entries()) {
        if (values.has(value.value)) {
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
            optionId: saved.id,
            value: value.value,
            label: value.label,
            priceModifier:
              value.priceModifier === undefined ? 0 : value.priceModifier,
            displayOrder: value.displayOrder ?? j,
            metadata: value.metadata ?? null,
          }),
        );

        values.set(value.value, savedValue);
      }

      lookup.set(option.name, values);
    }

    return lookup;
  }

  // Thay thế danh sách thuộc tính của sản phẩm.
  private async replaceAttributes(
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
