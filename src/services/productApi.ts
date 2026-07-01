import { api } from './api';
import { pdfResponseHandler, type PdfExportResult } from '@/lib/pdfExport';
import type {
  DataResponse,
  PaginatedResponse,
  Product,
  ProductCategory,
} from '@/types/api';

export type ProductSortField = 'name' | 'category' | 'reorderLevel' | 'createdAt';

export interface ListProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: ProductCategory;
  sortBy?: ProductSortField;
  sortDir?: 'asc' | 'desc';
}

/** Result of POST /products/bulk-delete — what was removed and what was kept (and why). */
export interface BulkDeleteResult {
  deletedIds: string[];
  blocked: { id: string; name: string; reason: string }[];
}

export interface ProductInput {
  name: string;
  genericName?: string;
  brand?: string;
  manufacturer?: string;
  dosageForm?: string;
  strength?: string;
  category: ProductCategory;
  unit?: string;
  unitsPerBox?: number;
  barcode?: string;
  reorderLevel?: number;
}

export const productApi = api.injectEndpoints({
  endpoints: (builder) => ({
    listProducts: builder.query<PaginatedResponse<Product>, ListProductsQuery>({
      query: (params) => ({ url: '/products', params }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((p) => ({ type: 'Product' as const, id: p.id })),
              { type: 'Product' as const, id: 'LIST' },
            ]
          : [{ type: 'Product' as const, id: 'LIST' }],
    }),

    getProduct: builder.query<Product, string>({
      query: (id) => ({ url: `/products/${id}` }),
      transformResponse: (res: DataResponse<Product>) => res.data,
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),

    createProduct: builder.mutation<Product, ProductInput>({
      query: (body) => ({ url: '/products', method: 'POST', body }),
      transformResponse: (res: DataResponse<Product>) => res.data,
      invalidatesTags: [{ type: 'Product', id: 'LIST' }],
    }),

    updateProduct: builder.mutation<Product, { id: string; body: Partial<ProductInput> }>({
      query: ({ id, body }) => ({ url: `/products/${id}`, method: 'PATCH', body }),
      transformResponse: (res: DataResponse<Product>) => res.data,
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Product', id },
        { type: 'Product', id: 'LIST' },
      ],
    }),

    // Guarded hard-delete of many products at once. The server skips any product
    // still referenced by a batch or sale and reports it in `blocked`.
    bulkDeleteProducts: builder.mutation<BulkDeleteResult, string[]>({
      query: (ids) => ({ url: '/products/bulk-delete', method: 'POST', body: { ids } }),
      transformResponse: (res: DataResponse<BulkDeleteResult>) => res.data,
      invalidatesTags: [{ type: 'Product', id: 'LIST' }],
    }),

    // Exports the product-list PDF (honouring the list filters). Returns a stored
    // URL (S3) or a direct download (no S3) — see pdfResponseHandler.
    exportProductsPdf: builder.mutation<PdfExportResult, ListProductsQuery>({
      query: (params) => ({ url: '/products/pdf', params, responseHandler: pdfResponseHandler }),
    }),
  }),
});

export const {
  useListProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useBulkDeleteProductsMutation,
  useExportProductsPdfMutation,
} = productApi;
