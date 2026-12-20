import { Transform } from 'class-transformer';
import { ValidateBy, ValidateIf } from 'class-validator';
import { isProductDecimal } from '../../shared/utils/product-price.util';

export function IsProductDecimal() {
  return ValidateBy({
    name: 'isProductDecimal',
    validator: { validate: isProductDecimal },
  });
}

// Bỏ qua validation khi undefined, nhưng không bỏ qua null.
export function IfDefined() {
  return ValidateIf((_, value: unknown) => value !== undefined);
}

// Giữ giá trị gốc để tránh ép kiểu ngầm.
export function RawInput(trim = false) {
  return Transform(
    ({ obj, key }) => {
      const value = obj[key];
      return trim && typeof value === 'string' ? value.trim() : value;
    },
    { toClassOnly: true },
  );
}
