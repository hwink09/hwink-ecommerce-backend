type QueryTransformParams = {
  obj: Record<string, unknown>;
  key: string;
};

// Đọc giá trị gốc để tránh ép kiểu ngầm.
export function getRawQueryValue({ obj, key }: QueryTransformParams): unknown {
  return obj[key];
}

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

export function toQueryNumber(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);

  return typeof value === 'string' && /^-?\d+(\.\d{1,2})?$/.test(value.trim())
    ? Number(value)
    : value;
}

export function toQueryBoolean(params: QueryTransformParams): unknown {
  const value = getRawQueryValue(params);

  if (value === 'true') return true;
  if (value === 'false') return false;

  return value;
}
