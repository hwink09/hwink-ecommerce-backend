import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { UserRole } from '../../shared/types/user-role.enum';
import {
  imageFilesInterceptor,
  imageFilesPipe,
} from '../../shared/upload/image-upload.config';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImageService } from './product-image.service';

@ApiTags('Ảnh sản phẩm')
@Controller('product-image')
export class ProductImageController {
  constructor(private readonly productImageService: ProductImageService) {}

  @Post('product/:productId/upload')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload ảnh sản phẩm (Admin)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
    },
  })
  @UseInterceptors(imageFilesInterceptor)
  // Pipe kiểm tra MIME từng file; giới hạn số lượng và dung lượng do interceptor xử lý.
  uploadAndCreate(
    @UploadedFiles(imageFilesPipe()) files: Express.Multer.File[],
    @Param('productId', uuidPipe) productId: string,
    @Query('altText') altText?: string,
  ) {
    return this.productImageService.uploadAndCreate(productId, files, altText);
  }

  @Get()
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Danh sách ảnh (Admin)' })
  findAll() {
    return this.productImageService.findAll();
  }

  @Get('product/:productId')
  @ApiOperation({ summary: 'Ảnh theo sản phẩm' })
  findByProductId(@Param('productId', uuidPipe) productId: string) {
    return this.productImageService.findByProductId(productId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết ảnh' })
  findOne(@Param('id', uuidPipe) id: string) {
    return this.productImageService.findOne(id);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cập nhật ảnh (Admin)' })
  update(
    @Param('id', uuidPipe) id: string,
    @Body() dto: UpdateProductImageDto,
  ) {
    return this.productImageService.update(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xóa ảnh (Admin)' })
  remove(@Param('id', uuidPipe) id: string) {
    return this.productImageService.remove(id);
  }
}
