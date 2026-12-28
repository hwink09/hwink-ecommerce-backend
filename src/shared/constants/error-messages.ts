// TODO(i18n): Dùng các nhóm và tên bên dưới làm khóa khi hỗ trợ nhiều ngôn ngữ.
export const ERROR_MESSAGES = {
  // Lỗi chung, dùng được ở mọi module
  common: {
    invalidRequest: 'Dữ liệu yêu cầu không hợp lệ.',
    invalidUuid: 'Mã định danh phải là UUID hợp lệ.',
    routeNotFound: 'Không tìm thấy đường dẫn yêu cầu.',
    tooManyRequests: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
    internal: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
  },
  // Đăng nhập, phân quyền và xác minh email
  auth: {
    unauthenticated: 'Bạn chưa đăng nhập.',
    loginRequired: 'Bạn cần đăng nhập để tiếp tục.',
    forbidden: 'Bạn không có quyền truy cập tài nguyên này.',
    invalidSecret: 'Thông tin xác thực nội bộ không hợp lệ.',
    verificationFailed: 'Mã xác minh không hợp lệ.',
    tokenExpired: 'Mã xác minh đã hết hạn.',
    emailMismatch: 'Email không khớp với mã xác minh.',
  },
  // Người dùng
  user: {
    notFound: 'Không tìm thấy người dùng.',
  },
  // Danh mục và quan hệ cha - con
  category: {
    notFound: 'Không tìm thấy danh mục.',
    slugExists: 'Slug danh mục đã tồn tại.',
    parentNotFound: 'Danh mục cha không tồn tại.',
    selfParent: 'Danh mục không thể là danh mục cha của chính mình.',
    hasChildren: 'Không thể xóa danh mục vì vẫn còn danh mục con.',
    hasProducts: 'Không thể xóa danh mục vì vẫn còn sản phẩm.',
  },
  // Sản phẩm: thông tin chung, thuộc tính, giá và tồn kho
  product: {
    notFound: 'Không tìm thấy sản phẩm.',
    slugExists: 'Slug sản phẩm đã tồn tại.',
    skuExists: 'SKU sản phẩm đã tồn tại.',
    categoryNotFound: 'Danh mục được chọn không tồn tại.',
    optionsRequired: 'Sản phẩm có biến thể phải có ít nhất một tùy chọn.',
    variantsRequired: 'Sản phẩm có tùy chọn phải có ít nhất một biến thể.',
    variantStructureNull: 'options và variants không được là null.',
    variantStructureIncomplete:
      'Khi cập nhật biến thể, phải gửi cả options và variants.',
    duplicateData: 'Dữ liệu sản phẩm bị trùng lặp.',
    invalidAttributes: 'Danh sách thuộc tính sản phẩm không hợp lệ.',
    stockRequired:
      'Phải nhập số lượng tồn kho khi chuyển sang sản phẩm không có biến thể.',
    invalidDecimal:
      'Giá trị tiền tệ vượt giới hạn hoặc không thể biểu diễn chính xác.',
    invalidAttribute: (position: number) =>
      `Tên và giá trị của thuộc tính thứ ${position} không được để trống.`,
    invalidUpdateData:
      'Các trường bắt buộc của sản phẩm không được nhận giá trị null.',
    invalidPriceRange: 'Giá tối thiểu không được lớn hơn giá tối đa.',
  },
  // Biến thể: SKU, tùy chọn và tổ hợp giá trị
  variant: {
    duplicateSku: 'SKU của các biến thể không được trùng nhau.',
    skuExists: (sku: string) => `SKU biến thể "${sku}" đã tồn tại.`,
    duplicateOptionName: (name: string) =>
      `Tùy chọn "${name}" đã bị trùng lặp.`,
    duplicateOptionValue: (option: string, value: string) =>
      `Giá trị "${value}" bị trùng lặp trong tùy chọn "${option}".`,
    invalidPrice: (sku: string) =>
      `Giá bán của biến thể "${sku}" không hợp lệ.`,
    unknownOption: (sku: string, option: string) =>
      `Biến thể "${sku}" sử dụng tùy chọn "${option}" không tồn tại.`,
    unknownValue: (sku: string, option: string, value: string) =>
      `Giá trị "${value}" của biến thể "${sku}" không hợp lệ cho tùy chọn "${option}".`,
    duplicateOption: (sku: string, option: string) =>
      `Biến thể "${sku}" không được chọn tùy chọn "${option}" nhiều lần.`,
    invalidSelection: (sku: string) =>
      `Biến thể "${sku}" phải chọn đúng một giá trị cho mỗi tùy chọn.`,
    duplicateCombination: (sku: string) =>
      `Biến thể "${sku}" có tổ hợp tùy chọn trùng với biến thể khác.`,
  },
  // Upload và xóa file trên Supabase Storage
  storage: {
    uploadFailed: 'Không tải được tệp lên kho lưu trữ.',
    deleteFailed: 'Không xóa được tệp trên kho lưu trữ.',
  },
  // Ảnh sản phẩm
  productImage: {
    notFound: 'Không tìm thấy ảnh sản phẩm.',
    invalidVariant: 'Biến thể không tồn tại hoặc không thuộc sản phẩm này.',
    invalidKey: 'Đường dẫn ảnh không thuộc sản phẩm này.',
    keyExists: 'Ảnh này đã được sử dụng.',
    invalidFileCount: 'Số lượng ảnh tải lên không hợp lệ (tối đa 10 ảnh).',
    invalidFileType: 'Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.',
  },
} as const;
