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
  )
    return false;
  const text = String(value);
  return !text.includes('e') && (text.split('.')[1]?.length ?? 0) <= scale;
}

// Tách chữ số để tránh sai số khi nhân số thực với 100.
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

export function resolveVariantUnitPrice(
  product: Pick<Product, 'price'>,
  variant: ProductVariant | null | undefined,
): number {
  if (!variant) return product.price;
  if (variant.price != null) return variant.price;

  const modifierUnits = (variant.optionValues ?? []).reduce(
    (sum, link) => sum + toMinorUnits(link.optionValue?.priceModifier ?? 0),
    0n,
  );
  return priceWithModifiers(product.price, modifierUnits);
}

// Xác định giá hiển thị của sản phẩm trong danh sách.
export function resolveProductListingPrice(product: Product): number {
  const basePrice = product.price;

  if (!product.hasVariants) return basePrice;

  const activeVariants = (product.variants ?? []).filter(
    (variant) => variant.isActive,
  );

  if (!activeVariants.length) return basePrice;

  return Math.min(
    ...activeVariants.map((variant) =>
      resolveVariantUnitPrice(product, variant),
    ),
  );
}

// Xác định tổng tồn kho của sản phẩm.
export function resolveProductStockQuantity(product: Product): number {
  if (!product.hasVariants) {
    return product.stockQuantity;
  }

  return (product.variants ?? [])
    .filter((variant) => variant.isActive)
    .reduce((total, variant) => total + variant.stockQuantity, 0);
}
