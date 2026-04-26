import type { SupportTicket, SupportTicketPayload } from '@/types';

import { request } from './http';
import { normalizeListResponse, normalizeObjectResponse, normalizeSupportTicket } from './normalize';

export async function fetchSupportTickets(): Promise<{ items: SupportTicket[] }> {
  const result = await request<{ items?: SupportTicket[]; data?: SupportTicket[] } | SupportTicket[]>({
    url: '/api/support-tickets'
  });

  return normalizeListResponse(result, normalizeSupportTicket);
}

export async function createSupportTicket(payload: SupportTicketPayload): Promise<{ ticket: SupportTicket }> {
  const result = await request<SupportTicket | { ticket?: SupportTicket }>({
    url: '/api/support-tickets',
    method: 'POST',
    data: {
      category: payload.category,
      subject: payload.subject,
      content: payload.content,
      contact: payload.contact,
      related_type: payload.relatedType,
      related_id: payload.relatedId,
      client_context: payload.clientContext
    }
  });

  return { ticket: normalizeSupportTicket(normalizeObjectResponse<SupportTicket>(result, ['ticket'])) };
}

export async function fetchSupportTicket(ticketId: number | string): Promise<{ ticket: SupportTicket }> {
  const result = await request<SupportTicket | { ticket?: SupportTicket }>({
    url: `/api/support-tickets/${encodeURIComponent(String(ticketId))}`
  });

  return { ticket: normalizeSupportTicket(normalizeObjectResponse<SupportTicket>(result, ['ticket'])) };
}
