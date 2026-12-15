import { create } from 'zustand';
import { Dashboard, DashboardPolicy } from '../types/api';
import { forEmployees, kindOfDashboardPolicy } from '../utils/policies';

interface AuthState {
  isLoading: boolean; // restoring the saved session on launch
  isAuthenticated: boolean;
  dashboard: Dashboard | null;
  dashboardError: string | null;
  needsOnboarding: boolean; // must_change_password / must_verify_contact (§5.3)
  features: Record<string, boolean | undefined>; // from /mobile/config/
  setNeedsOnboarding: (v: boolean) => void;
  setFeatures: (f: Record<string, boolean | undefined>) => void;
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
  needsOnboarding: false,
  features: {},
  setNeedsOnboarding: (needsOnboarding) => set({ needsOnboarding }),
  setFeatures: (features) => set({ features }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated, isLoading: false }),
  // Every screen reads policies from here, so hidden policies (GPA) and the display order are applied once.
  setDashboard: (dashboard) => set({ dashboard: dashboard ? forEmployees(dashboard) : null, dashboardError: null }),
  setDashboardError: (dashboardError) => set({ dashboardError }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ isAuthenticated: false, dashboard: null, dashboardError: null, needsOnboarding: false, isLoading: false }),
}));

// The main health policy drives the hero card; others are listed below it.
export const primaryPolicy = (d: Dashboard | null): DashboardPolicy | undefined => {
  if (!d?.policies?.length) return undefined;
  return (
    d.policies.find((p) => kindOfDashboardPolicy(p) === 'ipd') ??
    d.policies.find((p) => p.coverage?.sumInsured) ??
    d.policies[0]
  );
};
