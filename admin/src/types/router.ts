import type { ReactNode } from 'react';

export interface AppRouteDefinition {
  key: string;
  path: string;
  label: string;
  requiresAuth: boolean;
  description: string;
  element: ReactNode;
}
