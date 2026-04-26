export interface AdminHealthConfigStatus {
  status?: string;
  configured?: boolean;
  enabled?: boolean;
  [key: string]: boolean | number | string | null | undefined;
}

export interface AdminSystemHealth {
  status: string;
  checked_at?: string;
  environment?: string;
  app?: {
    name?: string | null;
    debug?: boolean;
    url_configured?: boolean;
  };
  database?: {
    status?: string;
    connection?: string;
    error?: string;
  };
  queue?: {
    status?: string;
    connection?: string;
    async_worker_recommended?: boolean;
    pending_generation_tasks?: number | null;
  };
  configs?: Record<string, AdminHealthConfigStatus>;
  storage?: {
    storage_path_writable?: boolean;
    logs_path_writable?: boolean;
  };
}
