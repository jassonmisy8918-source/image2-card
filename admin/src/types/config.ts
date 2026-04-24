import type { JsonValue } from './api';

export interface AiProviderConfig {
  id: number;
  name: string;
  base_url: string;
  model: string;
  endpoint_path: string;
  timeout_seconds: number;
  retry_times: number;
  is_enabled: boolean;
  extra?: JsonValue | null;
  has_api_key: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AiProviderConfigPayload {
  name?: string;
  base_url: string;
  api_key?: string;
  model: string;
  endpoint_path?: string;
  timeout_seconds?: number;
  retry_times?: number;
  is_enabled?: boolean;
  extra?: JsonValue;
}

export interface CosConfig {
  id: number;
  secret_id: string;
  bucket: string;
  region: string;
  cdn_domain?: string | null;
  upload_dir: string;
  is_enabled: boolean;
  has_secret_key: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CosConfigPayload {
  secret_id: string;
  secret_key?: string;
  bucket: string;
  region: string;
  cdn_domain?: string;
  upload_dir?: string;
  is_enabled?: boolean;
}

export interface WechatPayConfig {
  id: number;
  mch_id: string;
  app_id: string;
  certificate_serial_no?: string | null;
  private_key_path?: string | null;
  notify_url: string;
  is_enabled: boolean;
  has_api_v3_key: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WechatPayConfigPayload {
  mch_id: string;
  app_id: string;
  api_v3_key?: string;
  certificate_serial_no?: string;
  private_key_path?: string;
  notify_url: string;
  is_enabled?: boolean;
}

export interface WechatAdConfig {
  id: number;
  app_id: string;
  rewarded_video_ad_unit_id: string;
  reward_diamonds: number;
  daily_limit: number;
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WechatAdConfigPayload {
  app_id: string;
  rewarded_video_ad_unit_id: string;
  reward_diamonds: number;
  daily_limit: number;
  is_enabled?: boolean;
}
