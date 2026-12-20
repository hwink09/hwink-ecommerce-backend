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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { UserRole } from '../../shared/types/user-role.enum';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductListQueryDto } from './dto/product-list-query.dto';
import { SearchProductDto } from './dto/search-product.dto';
import { SuggestProductDto } from './dto/suggest-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductSearchService } from './product-search.service';
import { ProductService } from './product.service';

@ApiTags('Sản phẩm')
@Controller('product')
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly searchService: ProductSearchService,
  ) {}

  @Post()
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Tạo sản phẩm (Admin)' })
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Get('search')
  @ApiOperation({ summary: 'Tìm kiếm sản phẩm' })
  search(@Query() dto: SearchProductDto) {
    const { query, ...filters } = dto;

    return this.searchService.searchProducts(query, {
      ...filters,
      isActive: true,
    });
  }

  @Get('admin/search')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Tìm kiếm sản phẩm (Admin)' })
  searchAdmin(@Query() dto: SearchProductDto) {
    const { query, ...filters } = dto;

    return this.searchService.searchProducts(query, {
      ...filters,
      isActive: filters.isActive ?? null,
    });
  }

  @Get('admin/:id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Chi tiết sản phẩm (Admin)' })
  findOneAdmin(@Param('id', uuidPipe) id: string) {
    return this.productService.findOne(id, 'admin');
  }

  @Get('suggest')
  @ApiOperation({ summary: 'Gợi ý sản phẩm' })
  suggest(@Query() dto: SuggestProductDto) {
    return this.searchService.suggest(dto.query, dto.size);
  }

  @Get('featured')
  @ApiOperation({ summary: 'Sản phẩm nổi bật' })
  getFeatured(@Query() dto: ProductListQueryDto) {
    return this.searchService.getFeatured(dto.limit);
  }

  @Get('landing')
  @ApiOperation({ summary: 'Sản phẩm mới nhất' })
  getLanding(@Query() dto: ProductListQueryDto) {
    return this.searchService.getLanding(dto.limit);
  }

  @Get(':id/pricing')
  @ApiOperation({ summary: 'Giá và tồn kho sản phẩm' })
  findPricing(@Param('id', uuidPipe) id: string) {
    return this.productService.findPricing(id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết sản phẩm' })
  async findOne(@Param('id', uuidPipe) id: string) {
    const product = await this.productService.findOne(id);
    void this.productService.incrementView(id);

    return product;
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cập nhật sản phẩm (Admin)' })
  update(@Param('id', uuidPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.productService.update(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xóa sản phẩm (Admin)' })
  remove(@Param('id', uuidPipe) id: string) {
    return this.productService.remove(id);
  }
}
