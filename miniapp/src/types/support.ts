import type { JsonValue } from './api';

export type SupportTicketCategory = 'generation' | 'payment' | 'reward' | 'account' | 'other';
export type SupportTicketStatus = 'open' | 'pending' | 'resolved' | 'closed';
export type SupportTicketPriority = 'low' | 'normal' | 'high' | 'urgent';
export type SupportTicketRelatedType =
  | 'generation_task'
  | 'payment_order'
  | 'diamond_ledger'
  | 'reward_record'
  | 'ad_reward_record'
  | 'other';

export interface SupportTicket {
  id: number | string;
  userId?: number | string;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  subject: string;
  content: string;
  contact?: string | null;
  relatedType?: SupportTicketRelatedType | null;
  relatedId?: number | string | null;
  clientContext?: JsonValue | null;
  adminReply?: string | null;
  handledAt?: string | null;
  closedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportTicketPayload {
  category: SupportTicketCategory;
  subject: string;
  content: string;
  contact?: string;
  relatedType?: SupportTicketRelatedType;
  relatedId?: number | string;
  clientContext?: Record<string, string | number | boolean | undefined>;
}
