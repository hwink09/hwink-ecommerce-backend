import {
  BadRequestException,
  ParseUUIDPipe,
  ValidationError,
} from '@nestjs/common';
import { ERROR_MESSAGES } from '../constants/error-messages';
import { validationMessage } from '../constants/validation-messages';

export const uuidPipe = new ParseUUIDPipe({
  exceptionFactory: () =>
    new BadRequestException(ERROR_MESSAGES.common.invalidUuid),
});

// TODO(i18n): Chọn bản dịch theo ngôn ngữ yêu cầu khi định dạng lỗi từng trường.
function formatErrors(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap(({ property, constraints, children }) => {
    const path = parent ? `${parent}.${property}` : property;
    return [
      ...Object.entries(constraints ?? {}).map(([rule, detail]) =>
        validationMessage(path, rule, detail),
      ),
      ...formatErrors(children ?? [], path),
    ];
  });
}

export function validationException(errors: ValidationError[]) {
  return new BadRequestException(formatErrors(errors));
}
