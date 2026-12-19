// TODO(i18n): Dùng các nhóm và tên bên dưới làm khóa khi hỗ trợ nhiều ngôn ngữ.
export const ERROR_MESSAGES = {
  common: {
    invalidRequest: 'Dữ liệu yêu cầu không hợp lệ.',
    invalidUuid: 'Mã định danh phải là UUID hợp lệ.',
    routeNotFound: 'Không tìm thấy đường dẫn yêu cầu.',
    tooManyRequests: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
    internal: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
  },
  auth: {
    unauthenticated: 'Bạn chưa đăng nhập.',
    loginRequired: 'Bạn cần đăng nhập để tiếp tục.',
    forbidden: 'Bạn không có quyền truy cập tài nguyên này.',
    invalidSecret: 'Thông tin xác thực nội bộ không hợp lệ.',
    verificationFailed: 'Mã xác minh không hợp lệ.',
    tokenExpired: 'Mã xác minh đã hết hạn.',
    emailMismatch: 'Email không khớp với mã xác minh.',
  },
  user: {
    notFound: 'Không tìm thấy người dùng.',
  },
  category: {
    notFound: 'Không tìm thấy danh mục.',
    slugExists: 'Slug danh mục đã tồn tại.',
    parentNotFound: 'Danh mục cha không tồn tại.',
    selfParent: 'Danh mục không thể là danh mục cha của chính mình.',
    hasChildren: 'Không thể xóa danh mục vì vẫn còn danh mục con.',
    hasProducts: 'Không thể xóa danh mục vì vẫn còn sản phẩm.',
  },
  product: {
    notFound: 'Không tìm thấy sản phẩm.',
    slugExists: 'Slug sản phẩm đã tồn tại.',
    skuExists: 'SKU sản phẩm đã tồn tại.',
    categoryNotFound: 'Danh mục được chọn không tồn tại.',
    optionsRequired: 'Sản phẩm có biến thể phải có ít nhất một thuộc tính.',
    invalidDecimal:
      'Giá trị tiền tệ vượt giới hạn hoặc không thể biểu diễn chính xác.',
  },
  variant: {
    duplicateSku: 'SKU của các biến thể không được trùng nhau.',
    unknownOption: (sku: string, option: string) =>
      `Biến thể "${sku}" sử dụng thuộc tính "${option}" không tồn tại.`,
    unknownValue: (sku: string, option: string, value: string) =>
      `Giá trị "${value}" của biến thể "${sku}" không hợp lệ cho thuộc tính "${option}".`,
    duplicateOption: (sku: string, option: string) =>
      `Biến thể "${sku}" không được chọn thuộc tính "${option}" nhiều lần.`,
    invalidSelection: (sku: string) =>
      `Biến thể "${sku}" phải chọn đúng một giá trị cho mỗi thuộc tính.`,
    duplicateCombination: (sku: string) =>
      `Biến thể "${sku}" có tổ hợp thuộc tính trùng với biến thể khác.`,
  },
} as const;
