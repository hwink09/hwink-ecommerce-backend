import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import { PinoLogger } from 'nestjs-pino';
import { ERROR_MESSAGES } from '../../shared/constants/error-messages';

@Injectable()
export class SupabaseService {
  private readonly supabase: ReturnType<typeof createClient>;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(SupabaseService.name);

    const url = this.configService.getOrThrow<string>('SUPABASE_URL');
    const key = this.configService.getOrThrow<string>('SUPABASE_SECRET_KEY');

    // Secret key bỏ qua RLS: chỉ được dùng ở backend.
    // Server không đăng nhập người dùng nên không cần lưu session.
    this.supabase = createClient(url, key, { auth: { persistSession: false } });
  }

  /** Phần đầu cố định của URL public: .../storage/v1/object/public/<bucket> */
  private getPublicBaseUrl(): string {
    const url = this.configService
      .getOrThrow<string>('SUPABASE_URL')
      .replace(/\/+$/, ''); // bỏ dấu "/" thừa ở cuối

    return `${url}/storage/v1/object/public/${this.getBucketName()}`;
  }

  /**
   * Đổi URL public thành key để lưu DB hoặc xóa file.
   * Key thì giữ nguyên (bỏ "/" đầu), URL bên ngoài thì trả nguyên vẹn.
   */
  toStoragePath(value: string | null | undefined): string | null {
    if (!value) {
      return value ?? null;
    }

    const trimmed = value.trim();

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return trimmed.replace(/^\/+/, '');
    }

    const prefix = `${this.getPublicBaseUrl()}/`;

    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length).replace(/^\/+/, '');
    }

    return trimmed;
  }

  /** Đổi key trong DB thành URL public để trả cho client. */
  toPublicUrl(key: string | null | undefined): string | null {
    if (!key) {
      return key ?? null;
    }

    const trimmed = key.trim();

    // Đã là URL đầy đủ thì không ghép nữa
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    return `${this.getPublicBaseUrl()}/${trimmed.replace(/^\/+/, '')}`;
  }

  getBucketName(): string {
    return this.configService.getOrThrow<string>('SUPABASE_BUCKET_NAME');
  }

  /** Upload một file. upsert: false nghĩa là không ghi đè file trùng key. */
  async uploadFile(
    bucket: string,
    path: string,
    file: Buffer,
    contentType: string,
  ): Promise<void> {
    // Supabase không tự throw, phải kiểm tra error
    const { error } = await this.supabase.storage
      .from(bucket)
      .upload(path, file, { contentType, upsert: false });

    if (error) {
      this.logger.error(
        { msg: 'supabase.upload.failed', path, err: error },
        'Upload file lên Supabase thất bại',
      );

      throw new InternalServerErrorException(
        ERROR_MESSAGES.storage.uploadFailed,
      );
    }
  }

  /** Xóa một file theo key (không phải URL). */
  async deleteFile(bucket: string, path: string): Promise<void> {
    const { error } = await this.supabase.storage.from(bucket).remove([path]);

    if (error) {
      this.logger.error(
        { msg: 'supabase.delete.failed', path, err: error },
        'Xóa file trên Supabase thất bại',
      );

      throw new InternalServerErrorException(
        ERROR_MESSAGES.storage.deleteFailed,
      );
    }
  }
}
