import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm/repository/Repository.js';
import { SortBy } from '../../shared/types/sort-by.enum';
import { Product } from './entities/product.entity';

export interface SearchResult {
  products: Product[];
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
  ) {}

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

    // Khởi tạo QueryBuilder với tên định danh (alias) là 'product'
    // Sử dụng leftJoinAndSelect để lấy luôn cả thông tin danh mục (category) nối với sản phẩm đó
    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    // 1. Xử lý tìm kiếm theo từ khóa text
    if (query && query.trim()) {
      // Chuẩn bị chuỗi tìm kiếm: cắt khoảng trắng 2 đầu, in thường và kẹp giữa 2 dấu % để dùng lệnh LIKE
      const searchTerm = `%${query.trim().toLowerCase()}%`;

      // Tìm kiếm text trên nhiều cột khác nhau (tên SP, mô tả ngắn, mô tả chi tiết, mã SKU, và tên danh mục)
      // Hàm LOWER() ở 2 vế giúp tìm kiếm không phân biệt chữ hoa / chữ thường
      queryBuilder.andWhere(
        '(LOWER(product.name) LIKE :searchTerm OR ' +
          'LOWER(product.shortDescription) LIKE :searchTerm OR ' +
          'LOWER(product.description) LIKE :searchTerm OR ' +
          'LOWER(product.sku) LIKE :searchTerm OR ' +
          'LOWER(category.name) LIKE :searchTerm)',
        { searchTerm },
      );
    }

    // 2. Lọc theo trạng thái kinh doanh
    if (isActive !== undefined) {
      queryBuilder.andWhere('product.isActive = :isActive', { isActive });
    }

    // 3. Lọc theo danh mục
    if (categoryId) {
      queryBuilder.andWhere('product.categoryId = :categoryId', { categoryId });
    }

    // 4. Lọc mức giá tối thiểu
    if (minPrice !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', { minPrice });
    }

    // 5. Lọc mức giá tối đa
    if (maxPrice !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice });
    }

    // TODO: Hiện tại biến sortBy đã được nhận vào nhưng chưa được sử dụng.
    // Cần thêm các câu lệnh queryBuilder.orderBy(...) ở đây để xử lý logic sắp xếp.

    // 6. Tính toán vị trí bắt đầu lấy record (Offset) cho việc phân trang
    // Ví dụ: Đang ở trang 2, limit 20 -> Bỏ qua (2-1)*20 = 20 bản ghi đầu tiên
    const offset = (page - 1) * limit;

    // 7. Áp dụng phân trang vào câu lệnh SQL (skip = OFFSET, take = LIMIT)
    queryBuilder.skip(offset).take(limit);

    // 8. Thực thi truy vấn lên Database
    // getManyAndCount() sẽ chạy 2 query song song: một query đếm tổng (COUNT) và một query lấy data (SELECT)
    // Giúp tối ưu performance so với việc gọi getCount() và getMany() tuần tự
    const [products, total] = await queryBuilder.getManyAndCount();

    // 9. Trả về format dữ liệu cuối cùng cho Controller
    return {
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
