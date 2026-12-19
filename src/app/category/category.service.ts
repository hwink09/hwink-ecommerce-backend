import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { Product } from '../product/entities/product.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(dto: CreateCategoryDto) {
    const slugExists = await this.categoryRepository.findOne({
      where: { slug: dto.slug },
    });

    if (slugExists) {
      throw new ConflictException(ERROR_MESSAGES.category.slugExists);
    }

    if (dto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new BadRequestException(ERROR_MESSAGES.category.parentNotFound);
      }
    }

    const category = this.categoryRepository.create(dto);
    return this.categoryRepository.save(category);
  }

  findAll() {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  async findOne(id: string) {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: { children: true },
    });

    if (!category) {
      throw new NotFoundException(ERROR_MESSAGES.category.notFound);
    }

    return category;
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const exists = await this.categoryRepository.findOne({ where: { id } });

    if (!exists) {
      throw new NotFoundException(ERROR_MESSAGES.category.notFound);
    }

    if (dto.slug) {
      const duplicate = await this.categoryRepository.findOne({
        where: { slug: dto.slug, id: Not(id) },
      });

      if (duplicate) {
        throw new ConflictException(ERROR_MESSAGES.category.slugExists);
      }
    }

    if (dto.parentId) {
      if (dto.parentId === id) {
        throw new BadRequestException(ERROR_MESSAGES.category.selfParent);
      }

      const parent = await this.categoryRepository.findOne({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new BadRequestException(ERROR_MESSAGES.category.parentNotFound);
      }
    }

    await this.categoryRepository.update(id, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const exists = await this.categoryRepository.findOne({ where: { id } });

    if (!exists) {
      throw new NotFoundException(ERROR_MESSAGES.category.notFound);
    }

    const childCount = await this.categoryRepository.count({
      where: { parentId: id },
    });

    if (childCount > 0) {
      throw new ConflictException(ERROR_MESSAGES.category.hasChildren);
    }

    const productCount = await this.productRepository.count({
      where: { categoryId: id },
    });

    if (productCount > 0) {
      throw new ConflictException(ERROR_MESSAGES.category.hasProducts);
    }

    await this.categoryRepository.softDelete(id);

    return { success: true };
  }
}
