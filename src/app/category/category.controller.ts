import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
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
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Danh mục (Category)')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  // Tạo danh mục mới (Admin only)
  @Post()
  @ApiResponse(errorExample(401, ERROR_MESSAGES.auth.loginRequired, 'category'))
  @ApiResponse(errorExample(403, ERROR_MESSAGES.auth.forbidden, 'category'))
  @ApiResponse(
    errorExample(409, ERROR_MESSAGES.category.slugExists, 'category'),
  )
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
  @ApiResponse(
    errorExample(400, ERROR_MESSAGES.common.invalidUuid, 'category/abc'),
  )
  @ApiResponse(
    errorExample(
      404,
      ERROR_MESSAGES.category.notFound,
      'category/550e8400-e29b-41d4-a716-446655440001',
    ),
  )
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
  findOne(@Param('id', uuidPipe) id: string) {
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
  update(@Param('id', uuidPipe) id: string, @Body() dto: UpdateCategoryDto) {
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
  remove(@Param('id', uuidPipe) id: string) {
    return this.categoryService.remove(id);
  }
}
