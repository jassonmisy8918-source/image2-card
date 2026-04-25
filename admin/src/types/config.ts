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
  max_concurrency?: number | null;
  request_image_size?: string | null;
  request_quality?: string | null;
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
  max_concurrency?: number;
  request_image_size?: string;
  request_quality?: string;
  extra?: JsonValue;
}

export interface CosConfig {
  id: number;
  secret_id: string;
  bucket: string;
  region: string;
  cdn_domain?: string | null;
  upload_dir: string;
  result_dir?: string | null;
  signed_url_ttl_seconds?: number | null;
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
  result_dir?: string;
  signed_url_ttl_seconds?: number;
  is_enabled?: boolean;
}

export interface WechatPayConfig {
  id: number;
  mch_id: string;
  app_id: string;
  certificate_serial_no?: string | null;
  private_key_path?: string | null;
  platform_certificate_path?: string | null;
  notify_url: string;
  refund_notify_url?: string | null;
  order_expire_minutes?: number | null;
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
  platform_certificate_path?: string;
  notify_url: string;
  refund_notify_url?: string;
  order_expire_minutes?: number;
  is_enabled?: boolean;
}

export interface WechatMiniappConfig {
  id?: number;
  app_id: string;
  is_enabled: boolean;
  allow_mock_login: boolean;
  session_ttl_days?: number | null;
  has_app_secret: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WechatMiniappConfigPayload {
  app_id: string;
  app_secret?: string;
  is_enabled?: boolean;
  allow_mock_login?: boolean;
  session_ttl_days?: number;
}

export interface WechatAdConfig {
  id: number;
  app_id: string;
  rewarded_video_ad_unit_id: string;
  reward_diamonds: number;
  daily_limit: number;
  cooldown_seconds?: number | null;
  is_enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WechatAdConfigPayload {
  app_id: string;
  rewarded_video_ad_unit_id: string;
  reward_diamonds: number;
  daily_limit: number;
  cooldown_seconds?: number;
  is_enabled?: boolean;
}

export interface MiniappRuntimeConfig {
  app_name: string;
  security_note: string;
  login: {
    title: string;
    subtitle: string;
    button_text: string;
  };
  home: {
    title: string;
    hero_title: string;
    hero_subtitle: string;
    hero_cta: string;
    category_title: string;
    category_all_text: string;
    hot_title: string;
    latest_title: string;
  };
  create: {
    title: string;
    subtitle: string;
    upload_text: string;
    template_label: string;
    template_placeholder: string;
    template_hint: string;
    template_id_placeholder: string;
    count_label: string;
    price_prefix: string;
    submit_text: string;
    missing_template_toast: string;
    missing_upload_toast: string;
  };
  status: {
    title: string;
    loading_text: string;
    task_id_label: string;
    refresh_text: string;
  };
  tabs: {
    home: string;
    category: string;
    create: string;
    tasks: string;
    profile: string;
  };
  units: {
    diamond: string;
  };
  features: {
    show_center_create_tab: boolean;
  };
}

export interface MiniappConfigPayload {
  config: MiniappRuntimeConfig;
}
