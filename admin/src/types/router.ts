import type { ReactNode } from 'react';

export type AppRouteGroupKey = 'overview' | 'validation' | 'support' | 'catalog' | 'configs' | 'operations';

export interface AppRouteDefinition {
  key: string;
  path: string;
  label: string;
  group: AppRouteGroupKey;
  requiresAuth: boolean;
  description: string;
  element: ReactNode;
}
