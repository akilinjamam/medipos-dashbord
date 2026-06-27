import { api } from './api';
import type {
  Batch,
  DashboardReport,
  DataResponse,
  MoverRow,
  ProfitLossReport,
  SalesReport,
  StoredObject,
} from '@/types/api';

export interface DateRangeQuery {
  from: string;
  to: string;
  branchId?: string;
}

export interface MoversQuery extends DateRangeQuery {
  limit?: number;
  order?: 'fast' | 'slow';
}

export interface ExpiryQuery {
  branchId?: string;
  withinDays?: number;
}

export const reportApi = api.injectEndpoints({
  endpoints: (builder) => ({
    dashboard: builder.query<DashboardReport, void>({
      query: () => ({ url: '/reports/dashboard' }),
      transformResponse: (res: DataResponse<DashboardReport>) => res.data ?? {},
      providesTags: ['Report'],
    }),

    salesReport: builder.query<SalesReport, DateRangeQuery>({
      query: (params) => ({ url: '/reports/sales', params }),
      transformResponse: (res: DataResponse<SalesReport>) => res.data,
      providesTags: ['Report'],
    }),

    profitLoss: builder.query<ProfitLossReport, DateRangeQuery>({
      query: (params) => ({ url: '/reports/profit-loss', params }),
      transformResponse: (res: DataResponse<ProfitLossReport>) => res.data,
      providesTags: ['Report'],
    }),

    movers: builder.query<MoverRow[], MoversQuery>({
      query: (params) => ({ url: '/reports/movers', params }),
      transformResponse: (res: DataResponse<MoverRow[]>) => res.data,
      providesTags: ['Report'],
    }),

    expiryReport: builder.query<Batch[], ExpiryQuery>({
      query: (params) => ({ url: '/reports/expiry', params }),
      transformResponse: (res: DataResponse<Batch[]>) => res.data,
      providesTags: ['Report'],
    }),

    // Generates + stores the sales/profit report PDF, returning a URL.
    salesReportPdf: builder.mutation<StoredObject, DateRangeQuery>({
      query: (params) => ({ url: '/reports/sales/pdf', params }),
      transformResponse: (res: DataResponse<StoredObject>) => res.data,
    }),

    // Owner-only: rebuild a single day's pre-aggregated summary.
    rebuildSummary: builder.mutation<{ rebuiltBranches: number }, { date?: string }>({
      query: (body) => ({ url: '/reports/rebuild-summary', method: 'POST', body }),
      transformResponse: (res: DataResponse<{ rebuiltBranches: number }>) => res.data,
      invalidatesTags: ['Report'],
    }),
  }),
});

export const {
  useDashboardQuery,
  useSalesReportQuery,
  useProfitLossQuery,
  useMoversQuery,
  useExpiryReportQuery,
  useSalesReportPdfMutation,
  useRebuildSummaryMutation,
} = reportApi;
