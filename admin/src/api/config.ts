import type { ApiEnvelope } from '@/types/api';
import type {
  AiProviderConfig,
  AiProviderConfigPayload,
  CosConfig,
  CosConfigPayload,
  MiniappConfigPayload,
  MiniappRuntimeConfig,
  WechatAdConfig,
  WechatAdConfigPayload,
  WechatMiniappConfig,
  WechatMiniappConfigPayload,
  WechatPayConfig,
  WechatPayConfigPayload
} from '@/types/config';

import { http } from './http';

export async function fetchAiProviderConfig(): Promise<AiProviderConfig | null> {
  const response = await http.get<ApiEnvelope<{ config: AiProviderConfig | null }>>('/configs/ai-provider');
  return response.data.data.config;
}

export async function saveAiProviderConfig(payload: AiProviderConfigPayload): Promise<AiProviderConfig> {
  const response = await http.put<ApiEnvelope<{ config: AiProviderConfig }>>('/configs/ai-provider', payload);
  return response.data.data.config;
}

export async function fetchCosConfig(): Promise<CosConfig | null> {
  const response = await http.get<ApiEnvelope<{ config: CosConfig | null }>>('/configs/cos');
  return response.data.data.config;
}

export async function saveCosConfig(payload: CosConfigPayload): Promise<CosConfig> {
  const response = await http.put<ApiEnvelope<{ config: CosConfig }>>('/configs/cos', payload);
  return response.data.data.config;
}

export async function fetchWechatPayConfig(): Promise<WechatPayConfig | null> {
  const response = await http.get<ApiEnvelope<{ config: WechatPayConfig | null }>>('/configs/wechat-pay');
  return response.data.data.config;
}

export async function saveWechatPayConfig(payload: WechatPayConfigPayload): Promise<WechatPayConfig> {
  const response = await http.put<ApiEnvelope<{ config: WechatPayConfig }>>('/configs/wechat-pay', payload);
  return response.data.data.config;
}

export async function downloadWechatPayCertificate(): Promise<{
  platform_certificate_path: string;
  platform_certificate_serial_no: string;
}> {
  const response = await http.post<
    ApiEnvelope<{
      platform_certificate_path: string;
      platform_certificate_serial_no: string;
    }>
  >('/configs/wechat-pay/download-certificate');

  return response.data.data;
}

export async function fetchWechatMiniappConfig(): Promise<WechatMiniappConfig | null> {
  const response = await http.get<ApiEnvelope<{ config: WechatMiniappConfig | null }>>('/configs/wechat-miniapp');
  return response.data.data.config;
}

export async function saveWechatMiniappConfig(payload: WechatMiniappConfigPayload): Promise<WechatMiniappConfig> {
  const response = await http.put<ApiEnvelope<{ config: WechatMiniappConfig }>>('/configs/wechat-miniapp', payload);
  return response.data.data.config;
}

export async function fetchWechatAdConfig(): Promise<WechatAdConfig | null> {
  const response = await http.get<ApiEnvelope<{ config: WechatAdConfig | null }>>('/configs/wechat-ad');
  return response.data.data.config;
}

export async function saveWechatAdConfig(payload: WechatAdConfigPayload): Promise<WechatAdConfig> {
  const response = await http.put<ApiEnvelope<{ config: WechatAdConfig }>>('/configs/wechat-ad', payload);
  return response.data.data.config;
}

export async function fetchMiniappConfig(): Promise<MiniappRuntimeConfig> {
  const response = await http.get<ApiEnvelope<{ config: MiniappRuntimeConfig }>>('/configs/miniapp');
  return response.data.data.config;
}

export async function saveMiniappConfig(payload: MiniappConfigPayload): Promise<MiniappRuntimeConfig> {
  const response = await http.put<ApiEnvelope<{ config: MiniappRuntimeConfig }>>('/configs/miniapp', payload);
  return response.data.data.config;
}
