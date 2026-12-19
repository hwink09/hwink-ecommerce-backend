import { STATUS_CODES } from 'node:http';
import { ERROR_MESSAGES } from '../shared/constants/error-messages';
import { buildApiErrorPayload } from '../shared/helpers/api-error-response';

export function errorExample(status: number, message: string, path: string) {
  const example = buildApiErrorPayload(status, message, STATUS_CODES[status], {
    requestId: '550e8400-e29b-41d4-a716-446655440000',
    path: '/api/v1/' + path,
  });
  return {
    status,
    description: STATUS_CODES[status],
    schema: { example: { ...example, timestamp: '2026-12-19T03:00:00.000Z' } },
  };
}

const productFields = {
  categoryId: 'c0ffee00-1111-4222-8333-444455556666',
  name: 'iPhone 15',
  slug: 'iphone-15',
  sku: 'SKU-IP15',
  shortDescription: 'Điện thoại Apple iPhone 15',
  description: 'Màn hình 6,1 inch',
  price: 25990000,
  compareAtPrice: 28990000,
  stockQuantity: 0,
  isActive: true,
  isFeatured: true,
};
const priceAndStock = {
  basePrice: productFields.price,
  displayPrice: 26990000,
  productStockQuantity: productFields.stockQuantity,
  availableStockQuantity: 12,
  hasVariants: true,
};
const product = {
  id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
  ...productFields,
  ...priceAndStock,
  viewCount: 0,
  ratingAverage: 0,
  reviewCount: 0,
};
const listing = { ...product, categoryName: 'Điện thoại' };
const pagination = { total: 1, page: 1, limit: 20, totalPages: 1 };
const optionValue = { value: '256gb', label: '256 GB', priceModifier: 1000000 };
const option = { name: 'Dung lượng', type: 'select' };
const selection = { option: option.name, value: optionValue.value };
const variant = {
  sku: 'SKU-IP15-256',
  stockQuantity: priceAndStock.availableStockQuantity,
  compareAtPrice: 29990000,
  isActive: true,
};
const variantPricing = {
  id: 'b1b2c3d4-e5f6-4890-abcd-ef1234567890',
  price: priceAndStock.displayPrice,
  compareAtPrice: variant.compareAtPrice,
  stockQuantity: variant.stockQuantity,
  isActive: variant.isActive,
};
const attribute = {
  key: 'Thương hiệu',
  value: 'Apple',
  group: 'Thông tin chung',
  isFilterable: true,
};
const timestamps = {
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
};
const productDetail = {
  ...product,
  ...timestamps,
  weight: 171,
  category: {
    id: product.categoryId,
    name: listing.categoryName,
    slug: 'dien-thoai',
    description: 'Danh mục điện thoại',
    imageKey: null,
    parentId: null,
    isActive: true,
    displayOrder: 0,
    ...timestamps,
  },
  options: [
    {
      id: 'c1b2c3d4-e5f6-4890-abcd-ef1234567890',
      ...option,
      displayOrder: 0,
      values: [
        {
          id: 'd1b2c3d4-e5f6-4890-abcd-ef1234567890',
          ...optionValue,
          displayOrder: 0,
          metadata: null,
        },
      ],
    },
  ],
  variants: [
    {
      ...variantPricing,
      sku: variant.sku,
      barcode: null,
      priceOverride: null,
      lowStockThreshold: 0,
      weight: null,
      slug: null,
      imageUrl: null,
      optionValues: [{ ...selection, label: optionValue.label }],
    },
  ],
  attributes: [
    {
      id: 'e1b2c3d4-e5f6-4890-abcd-ef1234567890',
      ...attribute,
      displayOrder: 0,
    },
  ],
};

export const ResEx = {
  auth: {
    verifyEmail: {
      success: true,
      message: 'Email đã được xác minh.',
    },
    unauthenticated: {
      success: false,
      authenticated: false,
      message: ERROR_MESSAGES.auth.unauthenticated,
      user: null,
    },
    me: {
      success: true,
      authenticated: true,
      user: {
        id: 'usr_01',
        email: 'user@example.com',
        name: 'Nguyễn Văn A',
        image: null,
        emailVerified: true,
        role: 'user',
        isAnonymous: false,
        phone: null,
        birthday: null,
        gender: null,
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-04-05T12:00:00.000Z',
      },
    },

    session: {
      success: true,
      authenticated: true,
      session: {
        token: 'sess_xxx',
        expiresAt: '2026-04-05T12:00:00.000Z',
      },
      user: {
        id: 'usr_01',
        email: 'user@example.com',
        name: 'Nguyễn Văn A',
        image: null,
        emailVerified: true,
        role: 'user',
        isAnonymous: false,
        phone: null,
        birthday: null,
        gender: null,
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-04-05T12:00:00.000Z',
      },
    },

    check: {
      authenticated: true,
      user: {
        id: 'usr_01',
        email: 'user@example.com',
        name: 'Nguyễn Văn A',
        image: null,
        emailVerified: true,
        role: 'user',
        isAnonymous: false,
        phone: null,
        birthday: null,
        gender: null,
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-04-05T12:00:00.000Z',
      },
    },
  },
  category: {
    one: {
      id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      name: 'Điện thoại',
      slug: 'dien-thoai',
      description: 'Danh mục điện thoại',
      imageKey: null,
      parentId: null,
      isActive: true,
      displayOrder: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    list: [
      {
        id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        name: 'Điện thoại',
        slug: 'dien-thoai',
        description: 'Danh mục điện thoại',
        imageKey: null,
        parentId: null,
        isActive: true,
        displayOrder: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    detail: {
      id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      name: 'Điện thoại',
      slug: 'dien-thoai',
      description: 'Danh mục điện thoại',
      imageKey: null,
      parentId: null,
      isActive: true,
      displayOrder: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      children: [],
    },
  },
  product: {
    createRequest: {
      ...productFields,
      weight: productDetail.weight,
      options: [{ ...option, values: [optionValue] }],
      variants: [{ ...variant, optionValues: [selection] }],
      attributes: [attribute],
    },
    updateRequest: { isFeatured: true },
    one: productDetail,
    adminOne: { ...productDetail, isActive: false },
    search: { products: [listing], ...pagination },
    adminSearch: { products: [{ ...listing, isActive: false }], ...pagination },
    suggest: [{ name: product.name, slug: product.slug }],
    list: [listing],
    pricing: {
      ...priceAndStock,
      price: priceAndStock.displayPrice,
      compareAtPrice: variant.compareAtPrice,
      stockQuantity: priceAndStock.availableStockQuantity,
      variantPricing: [variantPricing],
    },
    remove: { success: true },
  },
};
