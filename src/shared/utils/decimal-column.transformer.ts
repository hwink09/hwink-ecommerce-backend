import { ValueTransformer } from 'typeorm';

// Chuyển đổi dữ liệu giữa DB và ứng dụng cho kiểu decimal
export const decimalColumnTransformer: ValueTransformer = {
  // Gửi dữ liệu từ app lên DB (giữ nguyên)
  to: (value?: number | null) => value,

  // Nhận dữ liệu từ DB về app (chuyển thành number an toàn)
  from: (value?: string | number | null) => {
    if (value === null || value === undefined) {
      return null;
    }

    const num = typeof value === 'number' ? value : Number(String(value));

    return Number.isFinite(num) ? num : 0;
  },
};

// Cấu hình chung cho cột decimal (18 chữ số tổng, 2 chữ số thập phân)
export const decimalColumn = {
  type: 'decimal' as const,
  precision: 18,
  scale: 2,
  transformer: decimalColumnTransformer,
};

// Cấu hình cho phép giá trị null
export const nullableDecimalColumn = {
  ...decimalColumn,
  nullable: true as const,
};
