import type { Plan } from '@/types/api';

/**
 * Client mirror of the server's single `PLAN_FEATURES` map (design doc §8).
 * This is for *UI gating only* — hiding sections the plan can't use. The server
 * is the source of truth and enforces every limit independently.
 */
export interface PlanFeatures {
  branches: number;
  offlineMode: boolean;
  smsAlerts: boolean;
  apiAccess: boolean;
  whiteLabeling: boolean;
  prescriptionHistory: boolean;
}

export const PLAN_FEATURES: Record<Plan, PlanFeatures> = {
  silver: {
    branches: 1,
    offlineMode: false,
    smsAlerts: false,
    apiAccess: false,
    whiteLabeling: false,
    prescriptionHistory: false,
  },
  gold: {
    branches: 5,
    offlineMode: true,
    smsAlerts: true,
    apiAccess: false,
    whiteLabeling: false,
    prescriptionHistory: false,
  },
  platinum: {
    branches: Infinity,
    offlineMode: true,
    smsAlerts: true,
    apiAccess: true,
    whiteLabeling: true,
    prescriptionHistory: true,
  },
};

export type FeatureName = keyof Omit<PlanFeatures, 'branches'>;
