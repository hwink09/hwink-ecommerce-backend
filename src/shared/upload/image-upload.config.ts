import { BadRequestException, ParseFilePipeBuilder } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ERROR_MESSAGES } from '../constants/error-messages';

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_IMAGE_COUNT = 10;
export const IMAGE_FILES_FIELD = 'files';

const multerOptions = {
  // Multer chặn file lớn trước khi file đi vào service.
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (
    _request: Express.Request,
    file: Express.Multer.File,
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.mimetype)) {
      callback(
        new BadRequestException(ERROR_MESSAGES.productImage.invalidFileType),
        false,
      );
      return;
    }

    callback(null, true);
  },
};

/** Avatar, ảnh danh mục: field "file" */
export const imageFileInterceptor = FileInterceptor('file', multerOptions);

/** Ảnh sản phẩm: field "files", tối đa 10 ảnh */
export const imageFilesInterceptor = FilesInterceptor(
  IMAGE_FILES_FIELD,
  MAX_IMAGE_COUNT,
  multerOptions,
);

export const imageFilesPipe = () =>
  new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
    .build({
      fileIsRequired: true,
      exceptionFactory: () =>
        new BadRequestException(ERROR_MESSAGES.productImage.invalidFileType),
    });

export const imageFilePipe = imageFilesPipe;
