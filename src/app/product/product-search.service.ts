import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { SortBy } from '../../shared/types/sort-by.enum';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';
import { VariantOptionValue } from './entities/variant-option-value.entity';

export interface ProductSearchBody {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  basePrice: number;
  displayPrice: number;
  productStockQuantity: number;
  availableStockQuantity: number;
  hasVariants: boolean;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  categoryId: string;
  categoryName: string;
  ratingAverage: number;
  reviewCount: number;
  viewCount: number;
}

export interface SearchResult {
  products: ProductSearchBody[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Escape ký tự đặc biệt trong biểu thức LIKE.
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class ProductSearchService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductSearchService.name);
  }

  // Giá hiển thị là giá thấp nhất của các biến thể đang hoạt động.
  private getDisplayPrice(qb: SelectQueryBuilder<Product>): string {
    const modifiers = qb
      .subQuery()
      .select('COALESCE(SUM(ov.priceModifier), 0)')
      .from(VariantOptionValue, 'link')
      .innerJoin('link.optionValue', 'ov')
      .where('link.variantId = v.id')
      .getQuery();

    const variantPrice = qb
      .subQuery()
      .select(`MIN(COALESCE(v.price, p.price + ${modifiers}))`)
      .from(ProductVariant, 'v')
      .where('v.productId = p.id')
      .andWhere('v.isActive = true')
      .getQuery();

    return `CASE WHEN p.hasVariants THEN COALESCE(${variantPrice}, p.price) ELSE p.price END`;
  }

  private applySorting(
    qb: SelectQueryBuilder<Product>,
    sortBy: SortBy,
    query?: string,
  ): void {
    switch (sortBy) {
      case SortBy.PRICE_ASC:
        qb.orderBy('display_price', 'ASC');
        break;

      case SortBy.PRICE_DESC:
        qb.orderBy('display_price', 'DESC');
        break;

      case SortBy.RATING_DESC:
        qb.orderBy('p.ratingAverage', 'DESC');
        break;

      case SortBy.POPULAR:
        qb.orderBy('p.viewCount', 'DESC').addOrderBy('p.createdAt', 'DESC');
        break;

      case SortBy.NAME_ASC:
        qb.orderBy('p.name', 'ASC');
        break;

      case SortBy.NAME_DESC:
        qb.orderBy('p.name', 'DESC');
        break;

      case SortBy.CREATED_DESC:
        qb.orderBy('p.createdAt', 'DESC');
        break;

      case SortBy.RELEVANCE:
        if (!query) {
          qb.orderBy('p.createdAt', 'DESC');
          break;
        }

        qb.orderBy(
          `CASE
            WHEN LOWER(p.name) = LOWER(:exactQuery) THEN 1
            WHEN p.name ILIKE :startQuery THEN 2
            WHEN LOWER(p.sku) = LOWER(:exactQuery) THEN 3
            WHEN LOWER(c.name) = LOWER(:exactQuery) THEN 4
            WHEN p.shortDescription ILIKE :startQuery THEN 5
            ELSE 6
          END`,
          'ASC',
        )
          .addOrderBy('p.name', 'ASC')
          .setParameter('exactQuery', query)
          .setParameter('startQuery', escapeLike(query) + '%');

        break;
    }

    // Đảm bảo thứ tự ổn định khi phân trang.
    qb.addOrderBy('p.id', 'ASC');
  }

  // Truy vấn chung cho danh sách sản phẩm, giá và tồn kho.
  private listingQuery() {
    const qb = this.productRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c');

    const displayPrice = this.getDisplayPrice(qb);

    const stock = qb
      .subQuery()
      .select('COALESCE(SUM(v.stockQuantity), 0)')
      .from(ProductVariant, 'v')
      .where('v.productId = p.id')
      .andWhere('v.isActive = true')
      .getQuery();

    qb.addSelect(displayPrice, 'display_price').addSelect(
      `CASE WHEN p.hasVariants THEN ${stock} ELSE p.stockQuantity END`,
      'available_stock',
    );

    return { qb, displayPrice };
  }

  // Chuẩn hóa dữ liệu trả về.
  private async getProducts(
    qb: SelectQueryBuilder<Product>,
  ): Promise<ProductSearchBody[]> {
    const { entities, raw } = await qb.getRawAndEntities<{
      display_price: string;
      available_stock: string;
    }>();

    return entities.map((p, i) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      shortDescription: p.shortDescription ?? '',
      description: p.description ?? '',
      basePrice: p.price,
      displayPrice: Number(raw[i].display_price),
      productStockQuantity: p.stockQuantity,
      availableStockQuantity: Number(raw[i].available_stock),
      hasVariants: p.hasVariants,
      price: p.price,
      compareAtPrice: p.compareAtPrice ?? null,
      stockQuantity: p.stockQuantity,
      sku: p.sku,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      categoryId: p.categoryId,
      categoryName: p.category?.name ?? '',
      ratingAverage: p.ratingAverage,
      reviewCount: p.reviewCount,
      viewCount: p.viewCount,
    }));
  }

  // Tìm kiếm, lọc, sắp xếp và phân trang.
  async searchProducts(
    query: string | undefined,
    options: {
      page?: number;
      limit?: number;
      categoryId?: string;
      minPrice?: number;
      maxPrice?: number;
      isActive?: boolean | null;
      sortBy?: SortBy;
    } = {},
  ): Promise<SearchResult> {
    const {
      page = 1,
      limit = 20,
      categoryId,
      minPrice,
      maxPrice,
      isActive = true,
      sortBy = SortBy.RELEVANCE,
    } = options;

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(ERROR_MESSAGES.product.invalidPriceRange);
    }

    const { qb, displayPrice } = this.listingQuery();
    const keyword = query?.trim();

    // Admin truyền null để lấy cả sản phẩm đang và ngừng hoạt động.
    if (isActive !== null) {
      qb.where('p.isActive = :isActive', { isActive });
    }

    if (keyword) {
      qb.andWhere(
        `(
          p.name ILIKE :term OR
          p.shortDescription ILIKE :term OR
          p.description ILIKE :term OR
          p.sku ILIKE :term OR
          c.name ILIKE :term
        )`,
        { term: `%${escapeLike(keyword)}%` },
      );
    }

    if (categoryId) {
      qb.andWhere('p.categoryId = :categoryId', { categoryId });
    }

    if (minPrice !== undefined) {
      qb.andWhere(`${displayPrice} >= :minPrice`, { minPrice });
    }

    if (maxPrice !== undefined) {
      qb.andWhere(`${displayPrice} <= :maxPrice`, { maxPrice });
    }

    const total = await qb.getCount();

    this.applySorting(qb, sortBy, keyword);

    qb.offset((page - 1) * limit).limit(limit);

    return {
      products: await this.getProducts(qb),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Gợi ý sản phẩm theo từ khóa.
  async suggest(
    query: string,
    size = 5,
  ): Promise<Array<{ name: string; slug: string }>> {
    const keyword = query?.trim();
    if (!keyword) return [];

    try {
      const products = await this.productRepo
        .createQueryBuilder('p')
        .select(['p.name', 'p.slug'])
        .where('p.isActive = :isActive', { isActive: true })
        .andWhere('p.name ILIKE :term', {
          term: `${escapeLike(keyword)}%`,
        })
        .orderBy('p.viewCount', 'DESC')
        .addOrderBy('p.name', 'ASC')
        .addOrderBy('p.id', 'ASC')
        .limit(size)
        .getMany();

      return products.map(({ name, slug }) => ({ name, slug }));
    } catch (error) {
      this.logger.error({
        msg: 'product.suggest.failed',
        query,
        err: error instanceof Error ? error.message : String(error),
      });

      return [];
    }
  }

  async getFeatured(limit = 8): Promise<ProductSearchBody[]> {
    return this.latestProducts(limit, true);
  }

  async getLanding(limit = 8): Promise<ProductSearchBody[]> {
    return this.latestProducts(limit, false);
  }

  private latestProducts(limit: number, featuredOnly: boolean) {
    const { qb } = this.listingQuery();

    qb.where('p.isActive = true');

    if (featuredOnly) {
      qb.andWhere('p.isFeatured = true');
    }

    this.applySorting(qb, SortBy.CREATED_DESC);

    return this.getProducts(qb.limit(limit));
  }
}
