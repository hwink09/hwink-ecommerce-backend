import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PinoLogger } from 'nestjs-pino';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { SortBy } from '../../shared/types/sort-by.enum';
import { Product } from './entities/product.entity';

export interface ProductSearchBody {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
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

@Injectable()
export class ProductSearchService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductSearchService.name);
  }

  // Xử lý logic sắp xếp danh sách sản phẩm theo các tiêu chí khác nhau
  private applySorting(
    queryBuilder: SelectQueryBuilder<Product>,
    sortBy: SortBy,
    query?: string,
  ): void {
    switch (sortBy) {
      case SortBy.PRICE_ASC:
        queryBuilder.orderBy('p.price', 'ASC');
        break;
      case SortBy.PRICE_DESC:
        queryBuilder.orderBy('p.price', 'DESC');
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
        if (query && query.trim()) {
          const normalizedQuery = query.trim().toLowerCase();
          queryBuilder
            .orderBy(
              `CASE
                WHEN LOWER(p.name) = LOWER(:exactQuery) THEN 1
                WHEN LOWER(p.name) LIKE :startQuery THEN 2
                WHEN LOWER(p.sku) = LOWER(:exactQuery) THEN 3
                WHEN LOWER(c.name) = LOWER(:exactQuery) THEN 4
                WHEN LOWER(p.shortDescription) LIKE :startQuery THEN 5
                ELSE 6
              END`,
              'ASC',
            )
            .addOrderBy('p.name', 'ASC')
            .setParameter('exactQuery', normalizedQuery)
            .setParameter('startQuery', `${normalizedQuery}%`);
        } else {
          queryBuilder.orderBy('p.createdAt', 'DESC');
        }
        break;
    }
  }

  // Map dữ liệu từ Product Entity sang định dạng trả về (DTO)
  private transformToSearchBody(products: Product[]): ProductSearchBody[] {
    return products.map((product) => ({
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
      isActive?: boolean;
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

    // Khởi tạo truy vấn: p = product, c = category
    const queryBuilder = this.productRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c');

    // 1. Tìm kiếm theo từ khóa (Text Search)
    if (query && query.trim()) {
      // Escape ký tự đặc biệt để tránh SQL Injection
      const safeQuery = query.trim().toLowerCase().replace(/[%_]/g, '\\$&');
      const searchTerm = `%${safeQuery}%`;

      queryBuilder.andWhere(
        '(LOWER(p.name) LIKE :searchTerm OR ' +
          'LOWER(p.shortDescription) LIKE :searchTerm OR ' +
          'LOWER(p.description) LIKE :searchTerm OR ' +
          'LOWER(p.sku) LIKE :searchTerm OR ' +
          'LOWER(c.name) LIKE :searchTerm)',
        { searchTerm },
      );
    }

    // 2. Lọc theo trạng thái
    if (isActive !== undefined) {
      queryBuilder.andWhere('p.isActive = :isActive', { isActive });
    }

    // 3. Lọc theo danh mục
    if (categoryId) {
      queryBuilder.andWhere('p.categoryId = :categoryId', { categoryId });
    }

    // 4. Lọc khoảng giá
    if (minPrice !== undefined) {
      queryBuilder.andWhere('p.price >= :minPrice', { minPrice });
    }
    if (maxPrice !== undefined) {
      queryBuilder.andWhere('p.price <= :maxPrice', { maxPrice });
    }

    // 5. Áp dụng điều kiện sắp xếp
    this.applySorting(queryBuilder, sortBy, query);

    // 6. Tính toán và áp dụng phân trang (Pagination)
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // 7. Thực thi truy vấn (Lấy danh sách và đếm tổng số bản ghi)
    const [products, total] = await queryBuilder.getManyAndCount();

    // 8. Trả về format dữ liệu cuối cùng
    return {
      products: this.transformToSearchBody(products),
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
      if (!query || !query.trim()) {
        return [];
      }

      // Escape ký tự đặc biệt để chống lỗi SQL Injection với LIKE
      const safeQuery = query.trim().toLowerCase().replace(/[%_]/g, '\\$&');
      // Gợi ý thường dùng match từ đầu chuỗi (ví dụ: gõ "ip" -> ra "iphone")
      const searchTerm = `${safeQuery}%`;

      const products = await this.productRepository
        .createQueryBuilder('p')
        .select(['p.name', 'p.slug'])
        .where('p.isActive = :isActive', { isActive: true })
        .andWhere('LOWER(p.name) LIKE :searchTerm', { searchTerm })
        .orderBy('p.viewCount', 'DESC') // Ưu tiên gợi ý sản phẩm có lượt xem cao
        .addOrderBy('p.name', 'ASC')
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

  // Lấy danh sách sản phẩm nổi bật (Featured)
  async getFeatured(limit = 8): Promise<ProductSearchBody[]> {
    const products = await this.productRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c')
      .where('p.isFeatured = :featured', { featured: true })
      .andWhere('p.isActive = :isActive', { isActive: true })
      .orderBy('p.createdAt', 'DESC') // Ưu tiên các sản phẩm nổi bật mới được tạo
      .take(limit)
      .getMany();

    return this.transformToSearchBody(products);
  }

  // Lấy danh sách sản phẩm mới nhất (Landing)
  async getLanding(limit = 8): Promise<ProductSearchBody[]> {
    const products = await this.productRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'c')
      .where('p.isActive = :isActive', { isActive: true })
      .orderBy('p.createdAt', 'DESC') // Sắp xếp giảm dần theo ngày tạo (mới nhất lên đầu)
      .take(limit)
      .getMany();

    return this.transformToSearchBody(products);
  }
}
