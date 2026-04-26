import type { ApiEnvelope } from '@/types/api';
import type { AdminSystemHealth } from '@/types/health';

import { http } from './http';

export async function fetchAdminSystemHealth(): Promise<AdminSystemHealth> {
  const response = await http.get<ApiEnvelope<AdminSystemHealth>>('/system/health');

  return response.data.data;
}
