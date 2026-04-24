import type { ApiEnvelope } from '@/types/api';
import type {
  AiProviderConfig,
  AiProviderConfigPayload,
  CosConfig,
  CosConfigPayload,
  WechatAdConfig,
  WechatAdConfigPayload,
  WechatPayConfig,
  WechatPayConfigPayload
} from '@/types/config';

import { http } from './http';

export async function saveAiProviderConfig(payload: AiProviderConfigPayload): Promise<AiProviderConfig> {
  const response = await http.put<ApiEnvelope<{ config: AiProviderConfig }>>('/configs/ai-provider', payload);
  return response.data.data.config;
}

export async function saveCosConfig(payload: CosConfigPayload): Promise<CosConfig> {
  const response = await http.put<ApiEnvelope<{ config: CosConfig }>>('/configs/cos', payload);
  return response.data.data.config;
}

export async function saveWechatPayConfig(payload: WechatPayConfigPayload): Promise<WechatPayConfig> {
  const response = await http.put<ApiEnvelope<{ config: WechatPayConfig }>>('/configs/wechat-pay', payload);
  return response.data.data.config;
}

export async function saveWechatAdConfig(payload: WechatAdConfigPayload): Promise<WechatAdConfig> {
  const response = await http.put<ApiEnvelope<{ config: WechatAdConfig }>>('/configs/wechat-ad', payload);
  return response.data.data.config;
}
