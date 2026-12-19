import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { UserRole } from '../../shared/types/user-role.enum';
import { errorExample, ResEx } from '../../swagger/response-examples';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductListQueryDto } from './dto/product-list-query.dto';
import { SearchProductDto } from './dto/search-product.dto';
import { SuggestProductDto } from './dto/suggest-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductSearchService } from './product-search.service';
import { ProductService } from './product.service';

const productPath = 'product/' + ResEx.product.one.id;
const adminProductPath = 'product/admin/' + ResEx.product.one.id;
const invalidLimit = 'Trường "limit" phải nhỏ hơn hoặc bằng 20.';
const invalidPriceRange = 'Giá tối thiểu không được lớn hơn giá tối đa.';

@ApiTags('Sản phẩm (Product)')
@Controller('product')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly productSearchService: ProductSearchService,
  ) {}

  @Post()
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Tạo sản phẩm (Admin)',
    operationId: 'product_create',
  })
  @ApiBody({
    type: CreateProductDto,
    examples: { create: { value: ResEx.product.createRequest } },
  })
  @ApiCreatedResponse({
    description: 'Tạo sản phẩm thành công',
    schema: { example: ResEx.product.one },
  })
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.product.categoryNotFound, 'product'),
  )
  @ApiResponse(errorExample(401, ERROR_MESSAGES.auth.loginRequired, 'product'))
  @ApiResponse(errorExample(403, ERROR_MESSAGES.auth.forbidden, 'product'))
  @ApiResponse(errorExample(409, ERROR_MESSAGES.product.slugExists, 'product'))
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Get('search')
  @ApiOperation({
    summary: 'Tìm sản phẩm đang hoạt động',
    operationId: 'product_search',
    description: 'Luôn lọc theo isActive=true, kể cả khi truyền false.',
  })
  @ApiOkResponse({
    description: 'Kết quả tìm kiếm công khai theo trang',
    schema: { example: ResEx.product.search },
  })
  @ApiResponse(errorExample(400, invalidPriceRange, 'product/search'))
  search(@Query() dto: SearchProductDto) {
    const { query, ...filters } = dto;
    return this.productSearchService.searchProducts(query, {
      ...filters,
      isActive: true,
    });
  }

  @Get('admin/search')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Tìm sản phẩm theo trạng thái (Admin)',
    operationId: 'product_admin_search',
    description:
      'Không truyền isActive để xem cả hai trạng thái. Dùng false để chỉ xem sản phẩm ngừng hoạt động.',
  })
  @ApiOkResponse({
    description: 'Kết quả tìm kiếm theo trang, ví dụ với isActive=false',
    schema: { example: ResEx.product.adminSearch },
  })
  @ApiResponse(errorExample(400, invalidPriceRange, 'product/admin/search'))
  @ApiResponse(
    errorExample(
      401,
      ERROR_MESSAGES.auth.loginRequired,
      'product/admin/search',
    ),
  )
  @ApiResponse(
    errorExample(403, ERROR_MESSAGES.auth.forbidden, 'product/admin/search'),
  )
  searchAdmin(@Query() dto: SearchProductDto) {
    const { query, ...filters } = dto;
    return this.productSearchService.searchProducts(query, {
      ...filters,
      isActive: filters.isActive ?? null,
    });
  }

  @Get('admin/:id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Xem sản phẩm và tất cả biến thể (Admin)',
    operationId: 'product_admin_find_one',
    description: 'Bao gồm sản phẩm ngừng hoạt động. Không tăng lượt xem.',
  })
  @ApiParam({ name: 'id', format: 'uuid', example: ResEx.product.one.id })
  @ApiOkResponse({
    description: 'Xem sản phẩm và tất cả biến thể',
    schema: { example: ResEx.product.adminOne },
  })
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'product/admin/abc'),
  )
  @ApiResponse(
    errorExample(401, ERROR_MESSAGES.auth.loginRequired, adminProductPath),
  )
  @ApiResponse(
    errorExample(403, ERROR_MESSAGES.auth.forbidden, adminProductPath),
  )
  @ApiResponse(
    errorExample(404, ERROR_MESSAGES.product.notFound, adminProductPath),
  )
  findOneAdmin(@Param('id', uuidPipe) id: string) {
    return this.productService.findOne(id, 'admin');
  }

  @Get('suggest')
  @ApiOperation({
    summary: 'Gợi ý tên sản phẩm theo từ khóa',
    operationId: 'product_suggest',
  })
  @ApiOkResponse({
    description: 'Gợi ý tên sản phẩm theo từ khóa',
    schema: { example: ResEx.product.suggest },
  })
  @ApiResponse(
    errorExample(400, 'Trường "query" không được để trống.', 'product/suggest'),
  )
  suggest(@Query() dto: SuggestProductDto) {
    return this.productSearchService.suggest(dto.query, dto.size);
  }

  @Get('featured')
  @ApiOperation({
    summary: 'Danh sách sản phẩm nổi bật',
    operationId: 'product_featured',
  })
  @ApiOkResponse({
    description: 'Danh sách sản phẩm nổi bật',
    schema: { example: ResEx.product.list },
  })
  @ApiResponse(errorExample(400, invalidLimit, 'product/featured'))
  getFeatured(@Query() dto: ProductListQueryDto) {
    return this.productSearchService.getFeatured(dto.limit);
  }

  @Get('landing')
  @ApiOperation({
    summary: 'Danh sách sản phẩm mới nhất cho trang đích',
    operationId: 'product_landing',
  })
  @ApiOkResponse({
    description: 'Danh sách sản phẩm mới nhất cho trang đích',
    schema: { example: ResEx.product.list },
  })
  @ApiResponse(errorExample(400, invalidLimit, 'product/landing'))
  getLanding(@Query() dto: ProductListQueryDto) {
    return this.productSearchService.getLanding(dto.limit);
  }

  @Get(':id/pricing')
  @ApiOperation({
    summary: 'Giá và tồn kho của sản phẩm đang hoạt động',
    operationId: 'product_find_pricing',
  })
  @ApiParam({ name: 'id', format: 'uuid', example: ResEx.product.one.id })
  @ApiOkResponse({
    description: 'Giá và tồn kho của sản phẩm đang hoạt động',
    schema: { example: ResEx.product.pricing },
  })
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'product/abc/pricing'),
  )
  @ApiResponse(
    errorExample(
      404,
      ERROR_MESSAGES.product.notFound,
      productPath + '/pricing',
    ),
  )
  findPricing(@Param('id', uuidPipe) id: string) {
    return this.productService.findPricing(id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Xem chi tiết sản phẩm đang hoạt động',
    operationId: 'product_find_one',
    description:
      'Chỉ trả về biến thể đang hoạt động và tăng lượt xem khi tìm thấy sản phẩm.',
  })
  @ApiParam({ name: 'id', format: 'uuid', example: ResEx.product.one.id })
  @ApiOkResponse({
    description: 'Xem chi tiết sản phẩm đang hoạt động',
    schema: { example: ResEx.product.one },
  })
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'product/abc'),
  )
  @ApiResponse(errorExample(404, ERROR_MESSAGES.product.notFound, productPath))
  async findOne(@Param('id', uuidPipe) id: string) {
    const product = await this.productService.findOne(id);
    void this.productService.incrementView(id);
    return product;
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Cập nhật sản phẩm (Admin)',
    operationId: 'product_update',
    description:
      'Khi thay đổi cấu trúc biến thể, gửi đồng thời options và variants.',
  })
  @ApiParam({ name: 'id', format: 'uuid', example: ResEx.product.one.id })
  @ApiBody({
    type: UpdateProductDto,
    examples: { update: { value: ResEx.product.updateRequest } },
  })
  @ApiOkResponse({
    description: 'Cập nhật sản phẩm thành công',
    schema: { example: ResEx.product.one },
  })
  @ApiResponse(
    errorExample(
      400,
      ERROR_MESSAGES.product.variantStructureIncomplete,
      productPath,
    ),
  )
  @ApiResponse(
    errorExample(401, ERROR_MESSAGES.auth.loginRequired, productPath),
  )
  @ApiResponse(errorExample(403, ERROR_MESSAGES.auth.forbidden, productPath))
  @ApiResponse(errorExample(404, ERROR_MESSAGES.product.notFound, productPath))
  @ApiResponse(
    errorExample(409, ERROR_MESSAGES.product.slugExists, productPath),
  )
  update(@Param('id', uuidPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Xóa sản phẩm (Admin)',
    operationId: 'product_remove',
  })
  @ApiParam({ name: 'id', format: 'uuid', example: ResEx.product.one.id })
  @ApiOkResponse({
    description: 'Xóa sản phẩm thành công',
    schema: { example: ResEx.product.remove },
  })
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'product/abc'),
  )
  @ApiResponse(
    errorExample(401, ERROR_MESSAGES.auth.loginRequired, productPath),
  )
  @ApiResponse(errorExample(403, ERROR_MESSAGES.auth.forbidden, productPath))
  @ApiResponse(errorExample(404, ERROR_MESSAGES.product.notFound, productPath))
  remove(@Param('id', uuidPipe) id: string) {
    return this.productService.remove(id);
  }
}
