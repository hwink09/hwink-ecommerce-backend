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
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { UserRole } from '../../shared/types/user-role.enum';
import { errorExample, ResEx } from '../../swagger/response-examples';
import { CreateProductDto } from './dto/create-product.dto';
import { SearchProductDto } from './dto/search-product.dto';
import { SuggestProductDto } from './dto/suggest-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductSearchService } from './product-search.service';
import { ProductService } from './product.service';

@ApiTags('Sản phẩm (Product)')
@Controller('product')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly productSearchService: ProductSearchService,
  ) {}

  // Tạo sản phẩm mới (Admin only)
  @Post()
  @ApiResponse(errorExample(401, ERROR_MESSAGES.auth.loginRequired, 'product'))
  @ApiResponse(errorExample(403, ERROR_MESSAGES.auth.forbidden, 'product'))
  @ApiResponse(errorExample(409, ERROR_MESSAGES.product.slugExists, 'product'))
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Tạo sản phầm mới',
    operationId: 'product_create',
  })
  @ApiCreatedResponse({
    description: 'Tạo sản phẩm thành công',
    schema: { example: ResEx.product.one },
  })
  create(@Body() createProductDto: CreateProductDto) {
    return this.productService.create(createProductDto);
  }

  // Tìm kiếm sản phẩm theo điều kiện (Public)
  @Get('search')
  @ApiOperation({
    summary: 'Tìm kiếm sản phẩm theo điều kiện',
    operationId: 'product_search',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.search },
  })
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
  findOneAdmin(@Param('id', uuidPipe) id: string) {
    return this.productService.findOne(id, 'admin');
  }

  // Gọi ý từ khoá tìm kiếm
  @Get('suggest')
  @ApiOperation({
    summary: 'Gợi ý từ khóa tìm kiếm',
    operationId: 'product_suggest',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.suggest },
  })
  suggest(@Query() dto: SuggestProductDto) {
    return this.productSearchService.suggest(dto.query, dto.size);
  }

  // Sản phẩm nổi bật
  @Get('featured')
  @ApiOperation({
    summary: 'Sản phẩm nổi bật',
    operationId: 'product_featured',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.list },
  })
  getFeatured(@Query('limit') limit?: string) {
    const limitNum = Math.min(Math.max(parseInt(limit || '8', 10) || 8, 1), 20);
    return this.productSearchService.getFeatured(limitNum);
  }

  // Sản phẩm landing
  @Get('landing')
  @ApiOperation({
    summary: 'Sản phẩm trang landing',
    operationId: 'product_landing',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.list },
  })
  getLanding(@Query('limit') limit?: string) {
    const limitNum = Math.min(Math.max(parseInt(limit || '8', 10) || 8, 1), 20);
    return this.productSearchService.getLanding(limitNum);
  }

  // Sản phẩm landing
  @Get(':id/pricing')
  @ApiOperation({
    summary: 'Giá và tồn kho sản phẩm',
    operationId: 'product_find_pricing',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.pricing },
  })
  findPricing(@Param('id', uuidPipe) id: string) {
    return this.productService.findPricing(id);
  }

  // Lấy thông tin chi tiết sản phẩm (Public)
  @Get(':id')
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'product/abc'),
  )
  @ApiResponse(
    errorExample(
      404,
      ERROR_MESSAGES.product.notFound,
      'product/550e8400-e29b-41d4-a716-446655440001',
    ),
  )
  @ApiOperation({
    summary: 'Lấy thông tin chi tiết sản phẩm',
    operationId: 'product_find_one',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.one },
  })
  async findOne(@Param('id', uuidPipe) id: string) {
    const product = await this.productService.findOne(id);
    void this.productService.incrementView(id);
    return product;
  }

  // Cập nhật sản phẩm (Admin only)
  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Cập nhật sản phẩm',
    operationId: 'product_update',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: ResEx.product.one },
  })
  update(@Param('id', uuidPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  // Xóa sản phẩm (Admin only)
  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Xóa sản phẩm',
    operationId: 'product_remove',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi',
    schema: { example: { success: true } },
  })
  remove(@Param('id', uuidPipe) id: string) {
    return this.productService.remove(id);
  }
}
