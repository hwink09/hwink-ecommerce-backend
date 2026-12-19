import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ProductOptionValue } from './product-option-value.entity';
import { ProductVariant } from './product-variant.entity';

// Liên kết biến thể sản phẩm với giá trị tùy chọn.
@Entity()
export class VariantOptionValue {
  @PrimaryColumn({ type: 'uuid' })
  variantId: string;

  @Index()
  @PrimaryColumn({ type: 'uuid' })
  optionValueId: string;

  // Relations
  @ManyToOne(() => ProductVariant, (variant) => variant.optionValues, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'variant_id' })
  variant: ProductVariant;

  @ManyToOne(
    () => ProductOptionValue,
    (optionValue) => optionValue.variantOptionValues,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'option_value_id' })
  optionValue: ProductOptionValue;
}
