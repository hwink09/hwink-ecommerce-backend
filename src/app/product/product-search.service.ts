import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { SortBy } from '../../shared/types/sort-by.enum';
import { isProductDecimal } from '../../shared/utils/product-price.util';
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

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class ProductSearchService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductSearchService.name);
  }

  // Xây dựng biểu thức SQL xác định giá hiển thị của sản phẩm.
  private getDisplayPriceExpression(
    queryBuilder: SelectQueryBuilder<Product>,
  ): string {
    const modifierQuery = queryBuilder
      .subQuery()
      .select('COALESCE(SUM(ov.priceModifier), 0)')
      .from(VariantOptionValue, 'link')
      .innerJoin('link.optionValue', 'ov')
      .where('link.variantId = v.id')
      .getQuery();

    const variantPriceQuery = queryBuilder
      .subQuery()
      .select(`MIN(COALESCE(v.price, p.price + ${modifierQuery}))`)
      .from(ProductVariant, 'v')
      .where('v.productId = p.id')
      .andWhere('v.isActive = true')
      .getQuery();

    return `
    CASE
      WHEN p.hasVariants = true
      THEN COALESCE(${variantPriceQuery}, p.price)
      ELSE p.price
    END
  `;
  }

  // Xử lý logic sắp xếp danh sách sản phẩm theo các tiêu chí khác nhau
  private applySorting(
    queryBuilder: SelectQueryBuilder<Product>,
    sortBy: SortBy,

    query?: string,
  ): void {
    switch (sortBy) {
      case SortBy.PRICE_ASC:
        queryBuilder.orderBy('display_price', 'ASC');
        break;
      case SortBy.PRICE_DESC:
        queryBuilder.orderBy('display_price', 'DESC');
        break;
      case SortBy.RATING_DESC:
        queryBuilder.orderBy('p.ratingAverage', 'DESC');
        break;
      case SortBy.POPULAR:
        // Phổ biến: Ưu tiên lượt xem nhiều, sau đó đến sản phẩm mới nhất
        queryBuilder
          .orderBy('p.viewCount', 'DESC')
          .addOrderBy('p.createdAt', 'DESC');
        break;
      case SortBy.NAME_ASC:
        queryBuilder.orderBy('p.name', 'ASC');
        break;
      case SortBy.NAME_DESC:
        queryBuilder.orderBy('p.name', 'DESC');
        break;
      case SortBy.CREATED_DESC:
        queryBuilder.orderBy('p.createdAt', 'DESC');
        break;
      case SortBy.RELEVANCE:
        // Sắp xếp theo độ liên quan của từ khóa tìm kiếm
        if (query) {
          queryBuilder
            .orderBy(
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
        } else {
          queryBuilder.orderBy('p.createdAt', 'DESC');
        }
        break;
    }
    queryBuilder.addOrderBy('p.id', 'ASC');
  }

  private listingQuery() {
    const builder = this.productRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c');
    const displayPrice = this.getDisplayPriceExpression(builder);
    const stock = builder
      .subQuery()
      .select('COALESCE(SUM(v.stockQuantity), 0)')
      .from(ProductVariant, 'v')
      .where('v.productId = p.id')
      .andWhere('v.isActive = true')
      .getQuery();

    builder
      .addSelect(displayPrice, 'display_price')
      .addSelect(
        `CASE WHEN p.hasVariants THEN ${stock} ELSE p.stockQuantity END`,
        'available_stock',
      );
    return { builder, displayPrice };
  }

  private async getProducts(
    builder: SelectQueryBuilder<Product>,
  ): Promise<ProductSearchBody[]> {
    // Chỉ join danh mục nên mỗi sản phẩm tương ứng đúng một dòng SQL.
    const { entities, raw } = await builder.getRawAndEntities<{
      display_price: string;
      available_stock: string;
    }>();
    return entities.map((product, index) => ({
      basePrice: product.price,
      displayPrice: Number(raw[index].display_price),
      productStockQuantity: product.stockQuantity,
      availableStockQuantity: Number(raw[index].available_stock),
      hasVariants: product.hasVariants,
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription ?? '',
      description: product.description ?? '',
      price: product.price,
      compareAtPrice: product.compareAtPrice ?? null,
      stockQuantity: product.stockQuantity,
      sku: product.sku,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      categoryId: product.categoryId,
      categoryName: product.category?.name ?? '',
      ratingAverage: product.ratingAverage,
      reviewCount: product.reviewCount,
      viewCount: product.viewCount,
    }));
  }

  // Hàm chính xử lý tìm kiếm, lọc và phân trang sản phẩm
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

    for (const price of [minPrice, maxPrice]) {
      if (price !== undefined && (!isProductDecimal(price) || price < 0)) {
        throw new BadRequestException(ERROR_MESSAGES.product.invalidDecimal);
      }
    }
    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(
        'Giá tối thiểu không được lớn hơn giá tối đa.',
      );
    }

    const { builder, displayPrice } = this.listingQuery();
    // Chỉ truy vấn quản trị mới truyền null để lấy cả hai trạng thái.
    if (isActive !== null) {
      builder.where('p.isActive = :isActive', { isActive });
    }
    const keyword = query?.trim();
    if (keyword) {
      builder.andWhere(
        `(p.name ILIKE :term OR p.shortDescription ILIKE :term OR
          p.description ILIKE :term OR p.sku ILIKE :term OR c.name ILIKE :term)`,
        { term: '%' + escapeLike(keyword) + '%' },
      );
    }
    if (categoryId)
      builder.andWhere('p.categoryId = :categoryId', { categoryId });
    if (minPrice !== undefined)
      builder.andWhere(`${displayPrice} >= :minPrice`, { minPrice });
    if (maxPrice !== undefined)
      builder.andWhere(`${displayPrice} <= :maxPrice`, { maxPrice });

    const total = await builder.getCount();
    this.applySorting(builder, sortBy, keyword);
    builder.offset((page - 1) * limit).limit(limit);
    return {
      products: await this.getProducts(builder),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Trả về danh sách gợi ý nhanh (autocomplete) dựa trên từ khóa người dùng nhập
  async suggest(
    query: string,
    size: number = 5,
  ): Promise<Array<{ name: string; slug: string }>> {
    try {
      const keyword = query?.trim();
      if (!keyword) return [];
      const searchTerm = escapeLike(keyword) + '%';
      const products = await this.productRepository
        .createQueryBuilder('p')
        .select(['p.name', 'p.slug'])
        .where('p.isActive = :isActive', { isActive: true })
        .andWhere('p.name ILIKE :searchTerm', { searchTerm })
        .orderBy('p.viewCount', 'DESC') // Ưu tiên gợi ý sản phẩm có lượt xem cao
        .addOrderBy('p.name', 'ASC')
        .addOrderBy('p.id', 'ASC')
        .limit(size)
        .getMany();

      return products.map((product) => ({
        name: product.name,
        slug: product.slug,
      }));
    } catch (error) {
      this.logger.error({
        msg: 'product.suggest.failed',
        query,
        err: error instanceof Error ? error.message : String(error),
      });
      return []; // Trả về mảng rỗng để không làm gián đoạn trải nghiệm người dùng
    }
  }

  async getFeatured(limit = 8): Promise<ProductSearchBody[]> {
    return this.latestProducts(limit, true);
  }

  async getLanding(limit = 8): Promise<ProductSearchBody[]> {
    return this.latestProducts(limit, false);
  }

  private latestProducts(limit: number, featuredOnly: boolean) {
    const { builder } = this.listingQuery();
    builder.where('p.isActive = true');
    if (featuredOnly) builder.andWhere('p.isFeatured = true');
    this.applySorting(builder, SortBy.CREATED_DESC);
    return this.getProducts(builder.limit(limit));
  }
}
