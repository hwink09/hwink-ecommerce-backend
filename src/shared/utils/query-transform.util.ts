type QueryTransformParams = {
  obj: Record<string, unknown>;
  key: string;
};

// Lấy giá trị gốc trước khi implicit conversion xảy ra.
export function getRawQueryValue({ obj, key }: QueryTransformParams): unknown {
  return obj[key];
}

// Chuẩn hóa chuỗi tìm kiếm.
export function toQueryString(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);

  return typeof value === 'string' ? value.trim() : value;
}

export function toQueryInteger(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);
  return typeof value === 'string' && /^\d+$/.test(value.trim())
    ? Number(value)
    : value;
}

// Chuyển query parameter thành số.
export function toQueryNumber(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);

  if (typeof value === 'string') {
    const normalized = value.trim();

    if (/^-?\d+(?:\.\d{1,2})?$/.test(normalized)) {
      return Number(normalized);
    }
  }

  return value;
}

// Chuyển query parameter thành boolean.
export function toQueryBoolean(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);

  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;

  return value;
}
