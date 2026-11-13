import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { RequireRoles } from '../../core/decorators/roles-with-guard.decorator';
import { UserRole } from '../../shared/types/user-role.enum';
import { ResEx } from '../../swagger/response-examples';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Danh mục (Category)')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  // Tạo danh mục mới (Admin only)
  @Post()
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Tạo một danh mục mới',
    operationId: 'category_create',
  })
  @ApiCreatedResponse({
    description: 'Tạo danh mục thành công',
    schema: { example: ResEx.category.one },
  })
  create(@Body() createCategoryDto: CreateCategoryDto) {
    return this.categoryService.create(createCategoryDto);
  }

  // Lấy toàn bộ danh sách danh mục (Public)
  @Get()
  @ApiOperation({
    summary: 'Danh sách danh mục',
    operationId: 'category_find_all',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi thành công khi lấy danh sách danh mục',
    schema: { example: ResEx.category.list },
  })
  findAll() {
    return this.categoryService.findAll();
  }

  // Lấy chi tiết một danh mục theo ID (Public)
  @Get(':id')
  @ApiOperation({
    summary: 'Chi tiết một danh mục',
    operationId: 'category_find_one',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID của danh mục cần lấy chi tiết',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi thành công khi lấy chi tiết danh mục',
    schema: { example: ResEx.category.detail },
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoryService.findOne(id);
  }

  // Cập nhật thông tin một danh mục (Admin only)
  @Patch(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Cập nhật thông tin một danh mục',
    operationId: 'category_update',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID của danh mục cần cập nhật',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi thành công khi cập nhật danh mục',
    schema: { example: ResEx.category.one },
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(id, dto);
  }

  // Xóa một danh mục (Admin only)
  @Delete(':id')
  @ApiBearerAuth()
  @RequireRoles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Xóa một danh mục',
    operationId: 'category_remove',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID của danh mục cần xóa',
  })
  @ApiOkResponse({
    description: 'Ví dụ phản hồi thành công khi xóa danh mục',
    schema: { example: { success: true } },
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoryService.remove(id);
  }
}
