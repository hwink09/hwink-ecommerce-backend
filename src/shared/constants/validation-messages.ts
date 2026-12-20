// class-validator thay $constraint1 bằng giới hạn khai báo trên DTO.
export const VALIDATION_LIMITS = {
  arrayMaxSize: { message: 'không được vượt quá $constraint1 phần tử.' },
  min: { message: 'phải lớn hơn hoặc bằng $constraint1.' },
  max: { message: 'phải nhỏ hơn hoặc bằng $constraint1.' },
  minLength: { message: 'phải có ít nhất $constraint1 ký tự.' },
  maxLength: { message: 'không được vượt quá $constraint1 ký tự.' },
} as const;

const rules = {
  isString: 'phải là chuỗi ký tự.',
  isNotEmpty: 'không được để trống.',
  isNumber: 'phải là số.',
  isProductDecimal:
    'phải là số có tối đa 16 chữ số phần nguyên và 2 chữ số thập phân.',
  isInt: 'phải là số nguyên.',
  isBoolean: 'phải là true hoặc false.',
  isUuid: 'phải là UUID hợp lệ.',
  isEmail: 'phải là địa chỉ email hợp lệ.',
  isUrl: 'phải là đường dẫn hợp lệ.',
  isArray: 'phải là một mảng.',
  arrayNotEmpty: 'phải có ít nhất một phần tử.',
  isObject: 'phải là một đối tượng.',
  isEnum: 'có giá trị không hợp lệ.',
  nestedValidation: 'phải là một đối tượng hoặc một mảng.',
  whitelistValidation: 'không được phép gửi lên.',
} as const;

export function validationMessage(path: string, rule: string, detail: string) {
  const reason = Object.hasOwn(VALIDATION_LIMITS, rule)
    ? detail
    : (rules[rule as keyof typeof rules] ?? 'không hợp lệ.');
  return `Trường "${path}" ${reason}`;
}
