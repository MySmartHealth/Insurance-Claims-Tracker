import { create } from 'zustand';
import { Dashboard, DashboardPolicy } from '../types/api';
import { isHealthPolicy } from '../services/member';

interface AuthState {
  isLoading: boolean; // restoring the saved session on launch
  isAuthenticated: boolean;
  dashboard: Dashboard | null;
  dashboardError: string | null;
  setAuthenticated: (value: boolean) => void;
  setDashboard: (d: Dashboard | null) => void;
  setDashboardError: (msg: string | null) => void;
  setLoading: (loading: boolean) => void;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isLoading: true,
  isAuthenticated: false,
  dashboard: null,
  dashboardError: null,
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated, isLoading: false }),
  setDashboard: (dashboard) => set({ dashboard, dashboardError: null }),
  setDashboardError: (dashboardError) => set({ dashboardError }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ isAuthenticated: false, dashboard: null, dashboardError: null, isLoading: false }),
}));

// The main health policy drives the hero card; others are listed below it.
export const primaryPolicy = (d: Dashboard | null): DashboardPolicy | undefined => {
  if (!d?.policies?.length) return undefined;
  return (
    d.policies.find((p) => isHealthPolicy(p.policy.productName, p.policy.policyType)) ??
    d.policies.find((p) => p.coverage?.sumInsured) ??
    d.policies[0]
  );
};
