import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { uuidPipe } from '../../shared/helpers/validation-error';
import { UserRole } from '../../shared/types/user-role.enum';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Danh mục')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  // Tạo danh mục mới (Admin only)
  @Post()
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Tạo danh mục' })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  // Lấy toàn bộ danh sách danh mục (Public)
  @Get()
  @ApiOperation({ summary: 'Danh sách danh mục' })
  findAll() {
    return this.categoryService.findAll();
  }

  // Lấy chi tiết một danh mục theo ID (Public)
  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết danh mục' })
  findOne(@Param('id', uuidPipe) id: string) {
    return this.categoryService.findOne(id);
  }

  // Cập nhật thông tin một danh mục (Admin only)
  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cập nhật danh mục' })
  update(@Param('id', uuidPipe) id: string, @Body() dto: UpdateCategoryDto) {
    return this.categoryService.update(id, dto);
  }

  // Xóa một danh mục (Admin only)
  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xóa danh mục' })
  remove(@Param('id', uuidPipe) id: string) {
    return this.categoryService.remove(id);
  }
}
