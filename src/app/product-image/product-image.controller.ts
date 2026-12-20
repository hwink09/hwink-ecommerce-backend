import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImageService } from './product-image.service';

@ApiTags('Ảnh sản phẩm')
@Controller('product-image')
export class ProductImageController {
  constructor(private readonly productImageService: ProductImageService) {}

  @Post()
  @ApiOperation({ summary: 'Tạo ảnh sản phẩm' })
  create(@Body() createProductImageDto: CreateProductImageDto) {
    return this.productImageService.create(createProductImageDto);
  }

  @Get()
  @ApiOperation({ summary: 'Liệt kê ảnh sản phẩm' })
  findAll() {
    return this.productImageService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết ảnh sản phẩm' })
  findOne(@Param('id') id: string) {
    return this.productImageService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật ảnh sản phẩm' })
  update(
    @Param('id') id: string,
    @Body() updateProductImageDto: UpdateProductImageDto,
  ) {
    return this.productImageService.update(+id, updateProductImageDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa ảnh sản phẩm' })
  remove(@Param('id') id: string) {
    return this.productImageService.remove(+id);
  }
}
