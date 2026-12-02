import { apiRequest } from './apiClient';
import { VisitorRequest, VisitorStats } from '../types';

function buildQuery(params: Record<string, string | boolean | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'all') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const visitorService = {
  getVisitors(filters?: {
    status?: string;
    hostelId?: string;
    visitDate?: string;
    checkedInOnly?: boolean;
    q?: string;
  }) {
    return apiRequest<{ visitors: VisitorRequest[] }>(`/visitors${buildQuery(filters ?? {})}`);
  },

  getStats(hostelId?: string) {
    return apiRequest<{ stats: VisitorStats }>(`/visitors/stats${buildQuery({ hostelId })}`);
  },

  createVisitor(payload: {
    visitorName: string;
    relationship: string;
    visitorPhone: string;
    visitDate: string;
    expectedArrivalTime?: string;
    expectedDepartureTime?: string;
    timeSlot?: string;
    visitorCount?: number;
    organization?: string;
    vehicleInfo?: string;
    purpose: string;
    notes?: string;
  }) {
    return apiRequest<{ visitor: VisitorRequest }>('/visitors', {
      method: 'POST',
      body: payload,
    });
  },

  cancelVisitor(visitorId: string) {
    return apiRequest<{ visitor: VisitorRequest }>(`/visitors/${visitorId}/cancel`, {
      method: 'PATCH',
    });
  },

  reviewVisitor(
    visitorId: string,
    payload: {
      decision: 'under_review' | 'approve' | 'reject';
      remarks?: string;
      rejectionReason?: string;
    }
  ) {
    return apiRequest<{ visitor: VisitorRequest }>(`/visitors/${visitorId}/review`, {
      method: 'PATCH',
      body: payload,
    });
  },

  checkInVisitor(visitorId: string, note?: string) {
    return apiRequest<{ visitor: VisitorRequest }>(`/visitors/${visitorId}/check-in`, {
      method: 'PATCH',
      body: { note },
    });
  },

  checkOutVisitor(visitorId: string, note?: string) {
    return apiRequest<{ visitor: VisitorRequest }>(`/visitors/${visitorId}/check-out`, {
      method: 'PATCH',
      body: { note },
    });
  },
};
