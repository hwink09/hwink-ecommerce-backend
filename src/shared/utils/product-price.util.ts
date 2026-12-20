import { BadRequestException } from '@nestjs/common';
import type { ProductVariant } from '../../app/product/entities/product-variant.entity';
import type { Product } from '../../app/product/entities/product.entity';
import { ERROR_MESSAGES } from '../constants/error-messages';
import { decimalColumn } from './decimal-column.transformer';

const { precision, scale } = decimalColumn;
const integerLimit = 10 ** (precision - scale);

export function isProductDecimal(value: unknown): value is number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    Math.abs(value) >= integerLimit
  ) {
    return false;
  }

  const text = String(value);
  const decimals = text.split('.')[1]?.length ?? 0;

  return !text.includes('e') && decimals <= scale;
}

// Chuyển giá trị sang đơn vị nhỏ nhất để tránh sai số số thực.
export function toMinorUnits(value: number): bigint {
  if (!isProductDecimal(value)) {
    throw new BadRequestException(ERROR_MESSAGES.product.invalidDecimal);
  }

  const [whole, fraction = ''] = String(value).split('.');

  return BigInt(whole + fraction.padEnd(scale, '0'));
}

export function priceWithModifiers(
  basePrice: number,
  modifierUnits: bigint,
): number {
  const units = toMinorUnits(basePrice) + modifierUnits;
  const price = Number(`${units}e-${scale}`);

  if (toMinorUnits(price) !== units) {
    throw new BadRequestException(ERROR_MESSAGES.product.invalidDecimal);
  }

  return price;
}

// Ưu tiên giá riêng của biến thể, nếu không có thì tính từ giá gốc.
export function resolveVariantUnitPrice(
  product: Pick<Product, 'price'>,
  variant: ProductVariant | null | undefined,
): number {
  if (!variant) return product.price;
  if (variant.price != null) return variant.price;

  const modifiers = (variant.optionValues ?? []).reduce(
    (sum, link) => sum + toMinorUnits(link.optionValue?.priceModifier ?? 0),
    0n,
  );

  return priceWithModifiers(product.price, modifiers);
}

// Giá hiển thị là giá thấp nhất trong các biến thể đang hoạt động.
export function resolveProductListingPrice(product: Product): number {
  if (!product.hasVariants) return product.price;

  const variants = (product.variants ?? []).filter((v) => v.isActive);

  if (!variants.length) return product.price;

  return Math.min(...variants.map((v) => resolveVariantUnitPrice(product, v)));
}

export function resolveProductStockQuantity(product: Product): number {
  if (!product.hasVariants) return product.stockQuantity;

  return (product.variants ?? [])
    .filter((v) => v.isActive)
    .reduce((total, v) => total + v.stockQuantity, 0);
}
