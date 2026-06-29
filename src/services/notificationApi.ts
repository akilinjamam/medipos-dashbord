import { api } from './api';
import type { DataResponse } from '@/types/api';

export interface ExpiryAlertInput {
  managerPhone: string;
  withinDays: number;
}

export interface ExpiryAlertResult {
  queued: number;
  batches: number;
}

export interface DueReminderResult {
  queued: number;
  products?: number;
}

/**
 * Manual SMS triggers (Gold+ `smsAlerts`). In production these run from cron;
 * these endpoints are for manual/testing sends. Owner/manager only.
 */
export const notificationApi = api.injectEndpoints({
  endpoints: (builder) => ({
    triggerExpiryAlerts: builder.mutation<ExpiryAlertResult, ExpiryAlertInput>({
      query: (body) => ({ url: '/notifications/expiry-alerts', method: 'POST', body }),
      transformResponse: (res: DataResponse<ExpiryAlertResult>) => res.data,
    }),

    triggerDueReminders: builder.mutation<DueReminderResult, void>({
      query: () => ({ url: '/notifications/due-reminders', method: 'POST' }),
      transformResponse: (res: DataResponse<DueReminderResult>) => res.data,
    }),
  }),
});

export const { useTriggerExpiryAlertsMutation, useTriggerDueRemindersMutation } = notificationApi;
