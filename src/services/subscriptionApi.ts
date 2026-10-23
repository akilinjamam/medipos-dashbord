import { api } from './api';
import type {
  DataResponse,
  PaymentInfo,
  PaymentSession,
  Plan,
  RequestUpgradeBody,
  SubscriptionView,
  UpgradeRequest,
} from '@/types/api';

/**
 * Subscription & billing. `me` is the authoritative plan/status/limits view
 * (owner & manager can read; mutations are owner-only, enforced server-side).
 * The paid path is `initiatePayment` → redirect to the gateway → server webhook
 * activates the plan. `changePlan` is the direct (no-payment) admin/dev path.
 */
export const subscriptionApi = api.injectEndpoints({
  endpoints: (builder) => ({
    mySubscription: builder.query<SubscriptionView, void>({
      query: () => ({ url: '/subscriptions/me' }),
      transformResponse: (res: DataResponse<SubscriptionView>) => res.data,
      providesTags: ['Subscription'],
    }),

    initiatePayment: builder.mutation<PaymentSession, { plan: Plan }>({
      query: (body) => ({ url: '/subscriptions/initiate', method: 'POST', body }),
      transformResponse: (res: DataResponse<PaymentSession>) => res.data,
    }),

    changePlan: builder.mutation<SubscriptionView, { plan: Plan }>({
      query: (body) => ({ url: '/subscriptions/change-plan', method: 'POST', body }),
      transformResponse: (res: DataResponse<SubscriptionView>) => res.data,
      // Plan change realigns limits/features and the gated nav — refresh tenant too.
      invalidatesTags: ['Subscription', 'Tenant'],
    }),

    // Manual billing (gateway disabled): where to send money + TrxID requests.
    paymentInfo: builder.query<PaymentInfo, void>({
      query: () => ({ url: '/subscriptions/payment-info' }),
      transformResponse: (res: DataResponse<PaymentInfo>) => res.data,
    }),

    myUpgradeRequest: builder.query<UpgradeRequest | null, void>({
      query: () => ({ url: '/subscriptions/upgrade-request' }),
      transformResponse: (res: DataResponse<UpgradeRequest | null>) => res.data,
      providesTags: ['UpgradeRequest'],
    }),

    requestUpgrade: builder.mutation<UpgradeRequest, RequestUpgradeBody>({
      query: (body) => ({ url: '/subscriptions/upgrade-request', method: 'POST', body }),
      transformResponse: (res: DataResponse<UpgradeRequest>) => res.data,
      invalidatesTags: ['UpgradeRequest'],
    }),
  }),
});

export const {
  useMySubscriptionQuery,
  useInitiatePaymentMutation,
  useChangePlanMutation,
  usePaymentInfoQuery,
  useMyUpgradeRequestQuery,
  useRequestUpgradeMutation,
} = subscriptionApi;
