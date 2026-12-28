import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type {} from 'multer';
import { PinoLogger } from 'nestjs-pino';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { v7 as uuidv7 } from 'uuid';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { Product } from '../product/entities/product.entity';
import { SupabaseService } from '../supabase/supabase.service';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImage } from './entities/product-image.entity';

export class UploadedFileDto {
  originalName: string;
  filename: string;
  path: string;
  publicUrl: string;
  size: number;
  mimetype: string;
}

export class ProductImageResponseDto {
  id: string;
  productId: string;
  imageUrl: string | null;
  altText: string | null;
  displayOrder: number;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
  variantId: string | null;
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class ProductImageService {
  constructor(
    @InjectRepository(ProductImage)
    private readonly imageRepository: Repository<ProductImage>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    private readonly supabaseService: SupabaseService,
    private readonly dataSource: DataSource,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ProductImageService.name);
  }

  async findAll(): Promise<ProductImageResponseDto[]> {
    const images = await this.imageRepository.find({
      order: { displayOrder: 'ASC', createdAt: 'DESC' },
    });

    return images.map((image) => this.toResponseDto(image));
  }

  async findByProductId(productId: string): Promise<ProductImageResponseDto[]> {
    const images = await this.imageRepository.find({
      where: { productId },
      order: { isPrimary: 'DESC', displayOrder: 'ASC' },
    });

    return images.map((image) => this.toResponseDto(image));
  }

  async findOne(id: string): Promise<ProductImageResponseDto> {
    return this.toResponseDto(await this.getImageOrThrow(id));
  }

  async update(
    id: string,
    dto: UpdateProductImageDto,
  ): Promise<ProductImageResponseDto> {
    const image = await this.getImageOrThrow(id);

    // Không cho chuyển sản phẩm hoặc thay file qua update
    const { productId: _productId, imageKey: _imageKey, ...changes } = dto;
    void _productId;
    void _imageKey;

    if (changes.variantId) {
      await this.ensureVariantBelongs(changes.variantId, image.productId);
    }

    Object.assign(image, changes);

    return this.save(image);
  }

  async remove(id: string): Promise<void> {
    const image = await this.getImageOrThrow(id);
    const { imageKey, productId, isPrimary } = image;

    await this.dataSource.transaction(async (manager) => {
      await this.lockProduct(manager, productId);
      await manager.remove(ProductImage, image);

      if (isPrimary) {
        const nextPrimary = await manager.findOne(ProductImage, {
          where: { productId },
          order: { displayOrder: 'ASC', createdAt: 'ASC' },
        });

        if (nextPrimary) {
          nextPrimary.isPrimary = true;
          await manager.save(ProductImage, nextPrimary);
        }
      }
    });

    // Chỉ xóa file sau khi transaction DB đã commit thành công.
    await this.cleanupFiles([imageKey]);
  }

  async uploadFiles(
    files: Express.Multer.File[],
    productId: string,
  ): Promise<UploadedFileDto[]> {
    const bucket = this.supabaseService.getBucketName();
    const uploadResults = await Promise.allSettled(
      files.map(async (file) => {
        const extension = EXTENSION_BY_MIME[file.mimetype] ?? 'bin';
        const filename = `${uuidv7()}.${extension}`;
        const path = `product-${productId}/${filename}`;

        await this.supabaseService.uploadFile(
          bucket,
          path,
          file.buffer,
          file.mimetype,
        );

        return {
          originalName: file.originalname,
          filename,
          path,
          publicUrl: this.supabaseService.toPublicUrl(path)!,
          size: file.size,
          mimetype: file.mimetype,
        };
      }),
    );

    const uploaded = uploadResults.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    const failed = uploadResults.find((result) => result.status === 'rejected');

    // Một file lỗi thì dọn các file đã lên
    if (failed) {
      await this.cleanupFiles(uploaded.map((file) => file.path));
      throw failed.reason;
    }

    return uploaded;
  }

  async uploadAndCreate(
    productId: string,
    files: Express.Multer.File[],
    altText?: string,
  ): Promise<ProductImageResponseDto[]> {
    await this.ensureProductExists(productId);
    if (files.length === 0 || files.length > 10) {
      throw new BadRequestException(
        ERROR_MESSAGES.productImage.invalidFileCount,
      );
    }

    let uploaded: UploadedFileDto[] = [];

    try {
      uploaded = await this.uploadFiles(files, productId);

      // return await để lỗi transaction đi vào catch và dọn file đã upload.
      return await this.dataSource.transaction(async (manager) => {
        // Khóa product để tránh hai request cùng chọn primary.
        await this.lockProduct(manager, productId);

        const hasPrimary = await manager.exists(ProductImage, {
          where: { productId, isPrimary: true },
        });

        const row = await manager
          .createQueryBuilder(ProductImage, 'image')
          .select('MAX(image.displayOrder)', 'max')
          .where('image.productId = :productId', { productId })
          .getRawOne<{ max: number | null }>();

        const baseOrder = (row?.max ?? -1) + 1;

        const images = uploaded.map((file, index) =>
          manager.create(ProductImage, {
            productId,
            imageKey: file.path,
            altText: altText ?? file.originalName,
            displayOrder: baseOrder + index,
            isPrimary: index === 0 && !hasPrimary,
          }),
        );

        const saved = await manager.save(images);

        return saved.map((image) => this.toResponseDto(image));
      });
    } catch (error) {
      // Dọn file sau mọi lỗi xảy ra kể từ khi upload bắt đầu.
      await this.cleanupFiles(uploaded.map((file) => file.path));
      throw error;
    }
  }

  private async ensureProductExists(productId: string): Promise<void> {
    if (!(await this.productRepository.exists({ where: { id: productId } }))) {
      throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    }
  }

  private async lockProduct(manager: EntityManager, productId: string) {
    await manager
      .createQueryBuilder()
      .select('product.id')
      .from(Product, 'product')
      .where('product.id = :productId', { productId })
      .setLock('pessimistic_write')
      .getOne();
  }

  private async ensureVariantBelongs(
    variantId: string,
    productId: string,
  ): Promise<void> {
    const exists = await this.variantRepository.exists({
      where: { id: variantId, productId },
    });

    if (!exists) {
      throw new BadRequestException(ERROR_MESSAGES.productImage.invalidVariant);
    }
  }

  private async getImageOrThrow(id: string): Promise<ProductImage> {
    const image = await this.imageRepository.findOne({ where: { id } });

    if (!image) {
      throw new NotFoundException(ERROR_MESSAGES.productImage.notFound);
    }

    return image;
  }

  /** Lưu ảnh; nếu là ảnh chính thì bỏ cờ ảnh cũ trong cùng transaction. */
  private async save(image: ProductImage): Promise<ProductImageResponseDto> {
    const saved = await this.dataSource.transaction(async (manager) => {
      // Khóa product để các request đổi primary cùng sản phẩm được tuần tự hóa.
      await this.lockProduct(manager, image.productId);
      if (image.isPrimary) {
        await manager
          .createQueryBuilder()
          .update(ProductImage)
          .set({ isPrimary: false })
          .where('product_id = :productId AND is_primary = true', {
            productId: image.productId,
          })
          .execute();
      }

      return manager.save(ProductImage, image);
    });

    return this.toResponseDto(saved);
  }

  /** Xóa file, lỗi thì chỉ ghi log để không che lỗi chính. */
  private async cleanupFiles(paths: string[]): Promise<void> {
    if (paths.length === 0) return;

    const bucket = this.supabaseService.getBucketName();

    const results = await Promise.allSettled(
      paths.map((path) => this.supabaseService.deleteFile(bucket, path)),
    );

    const failedPaths = paths.filter(
      (_, index) => results[index].status === 'rejected',
    );

    if (failedPaths.length) {
      this.logger.error({ failedPaths }, 'Dọn file ảnh thất bại');
    }
  }

  // Response chỉ trả URL đã ghép; DB vẫn lưu key để đổi bucket/URL không phải sửa dữ liệu.
  private toResponseDto(image: ProductImage): ProductImageResponseDto {
    return {
      id: image.id,
      productId: image.productId,
      variantId: image.variantId,
      imageUrl: this.supabaseService.toPublicUrl(image.imageKey),
      altText: image.altText,
      displayOrder: image.displayOrder,
      isPrimary: image.isPrimary,
      createdAt: image.createdAt,
      updatedAt: image.updatedAt,
    };
  }
}
