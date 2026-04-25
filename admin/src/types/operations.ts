import type { JsonValue } from './api';

export interface AdminListQuery {
  page?: number;
  per_page?: number;
  keyword?: string;
  status?: string;
  type?: string;
  payment_channel?: string;
  user_id?: string | number;
  package_id?: string | number;
  image_type_id?: string | number;
  source_type?: string;
  target_type?: string;
  target_id?: string | number;
  provider_id?: string | number;
  date_from?: string;
  date_to?: string;
}

export interface RechargePackage {
  id: number | string;
  name: string;
  diamonds: number;
  bonus_diamonds?: number | null;
  total_diamonds?: number | null;
  price_cents: number;
  description?: string | null;
  badge_text?: string | null;
  sort_order?: number;
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RechargePackagePayload {
  name: string;
  diamonds: number;
  bonus_diamonds?: number;
  price_cents: number;
  description?: string;
  badge_text?: string;
  sort_order?: number;
  is_enabled?: boolean;
}

export interface AdminOrder {
  id: number | string;
  order_no?: string;
  user_id: number | string;
  package_id?: number | string | null;
  package_name?: string | null;
  openid?: string | null;
  amount_cents: number;
  diamonds: number;
  status: string;
  payment_channel?: string | null;
  prepay_id?: string | null;
  transaction_id?: string | null;
  prepay_payload?: JsonValue | null;
  query_payload?: JsonValue | null;
  close_payload?: JsonValue | null;
  refund_no?: string | null;
  wechat_refund_id?: string | null;
  refund_status?: string | null;
  refund_reason?: string | null;
  refund_payload?: JsonValue | null;
  refund_notify_payload?: JsonValue | null;
  refund_notify_status?: string | null;
  notify_failure_payload?: JsonValue | null;
  refund_failure_payload?: JsonValue | null;
  paid_at?: string | null;
  closed_at?: string | null;
  refund_requested_at?: string | null;
  refunded_at?: string | null;
  notify_payload?: JsonValue | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminGenerationTask {
  id: number | string;
  user_id: number | string;
  image_type_id?: number | string | null;
  image_type_name?: string | null;
  diamonds_cost?: number;
  status: string;
  prompt?: string | null;
  failure_reason?: string | null;
  input_image_url?: string | null;
  result_images?: string[] | null;
  input_payload?: JsonValue | null;
  response_payload?: JsonValue | null;
  refunded_at?: string | null;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AdminUser {
  id: number | string;
  nickname?: string | null;
  openid?: string | null;
  unionid?: string | null;
  avatar_url?: string | null;
  diamond_balance: number;
  total_recharged_diamonds?: number | null;
  total_consumed_diamonds?: number | null;
  invite_code?: string | null;
  inviter_id?: number | string | null;
  invited_count?: number | null;
  status?: string;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DiamondAdjustmentPayload {
  amount: number;
  remark?: string;
}

export interface AdminDiamondLedger {
  id: number | string;
  user_id: number | string;
  type: string;
  amount: number;
  balance_before?: number;
  balance_after?: number;
  source_type?: string | null;
  source_id?: number | string | null;
  operator_id?: number | string | null;
  remark?: string | null;
  created_at?: string;
}

export interface AdminRewardRecord {
  id: number | string;
  user_id: number | string;
  type: string;
  diamonds: number;
  status: string;
  source_type?: string | null;
  source_id?: number | string | null;
  failure_reason?: string | null;
  granted_at?: string | null;
  created_at?: string;
}

export interface AdminAiCallLog {
  id: number | string;
  generation_task_id?: number | string | null;
  ai_provider_config_id?: number | string | null;
  request_id?: string | null;
  provider_name?: string | null;
  model?: string | null;
  endpoint_path?: string | null;
  latency_ms?: number | null;
  http_status?: number | null;
  status: string;
  request_payload?: JsonValue | null;
  response_payload?: JsonValue | null;
  error_message?: string | null;
  created_at?: string;
}

export interface AdminOperationLog {
  id: number | string;
  admin_user_id?: number | string | null;
  action: string;
  target_type?: string | null;
  target_id?: number | string | null;
  payload?: JsonValue | null;
  ip?: string | null;
  created_at?: string;
}
