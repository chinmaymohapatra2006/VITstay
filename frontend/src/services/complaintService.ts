import {
  AdminComplaintAnalytics,
  AdminComplaintStats,
  ComplaintAssignmentRecord,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  MaintenanceComplaint,
  StaffMember,
  StudentComplaintStats,
  WardenComplaintStats,
} from '../types/services';
import { apiRequest } from './apiClient';

export interface ComplaintFiltersPayload {
  status?: string;
  category?: string;
  priority?: string;
  hostelId?: string;
  roomNumber?: string;
  q?: string;
  overdueOnly?: boolean;
  sortBy?: 'createdAt' | 'priority' | 'updatedAt' | 'dueAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateComplaintPayload {
  title: string;
  category: ComplaintCategory;
  description: string;
  location?: string;
  priority?: ComplaintPriority;
  attachmentNote?: string;
}

function toQueryString(filters?: ComplaintFiltersPayload): string {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  if (filters.priority && filters.priority !== 'all') params.set('priority', filters.priority);
  if (filters.hostelId && filters.hostelId !== 'all') params.set('hostelId', filters.hostelId);
  if (filters.roomNumber?.trim()) params.set('roomNumber', filters.roomNumber.trim());
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.overdueOnly) params.set('overdueOnly', 'true');
  if (filters.sortBy) params.set('sortBy', filters.sortBy);
  if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const complaintService = {
  // Student APIs
  getMyComplaints(filters?: ComplaintFiltersPayload): Promise<{ complaints: MaintenanceComplaint[] }> {
    return apiRequest<{ complaints: MaintenanceComplaint[] }>(
      `/complaints/my${toQueryString(filters)}`
    );
  },

  getMyStats(): Promise<{ stats: StudentComplaintStats }> {
    return apiRequest<{ stats: StudentComplaintStats }>('/complaints/my/stats');
  },

  getById(id: string): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(`/complaints/${encodeURIComponent(id)}`);
  },

  create(payload: CreateComplaintPayload): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>('/complaints', {
      method: 'POST',
      body: payload,
    });
  },

  addComment(id: string, message: string): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/complaints/${encodeURIComponent(id)}/comments`,
      { method: 'POST', body: { message } }
    );
  },

  reopen(id: string, reason: string): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/complaints/${encodeURIComponent(id)}/reopen`,
      { method: 'POST', body: { reason } }
    );
  },

  cancel(id: string, reason?: string): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/complaints/${encodeURIComponent(id)}/cancel`,
      { method: 'POST', body: { reason } }
    );
  },

  // Staff foundation APIs
  getAvailableStaff(hostelId?: string, category?: string): Promise<{ staff: StaffMember[] }> {
    const params = new URLSearchParams();
    if (hostelId) params.set('hostelId', hostelId);
    if (category) params.set('category', category);
    const qs = params.toString();
    return apiRequest<{ staff: StaffMember[] }>(
      `/staff/available-for-assignment${qs ? `?${qs}` : ''}`
    );
  },

  getAssignmentHistory(id: string): Promise<{ history: ComplaintAssignmentRecord[] }> {
    return apiRequest<{ history: ComplaintAssignmentRecord[] }>(
      `/complaints/${encodeURIComponent(id)}/assignment-history`
    );
  },

  // Warden APIs
  getWardenComplaints(
    filters?: ComplaintFiltersPayload
  ): Promise<{ complaints: MaintenanceComplaint[] }> {
    return apiRequest<{ complaints: MaintenanceComplaint[] }>(
      `/warden/complaints${toQueryString(filters)}`
    );
  },

  getWardenStats(): Promise<{ stats: WardenComplaintStats }> {
    return apiRequest<{ stats: WardenComplaintStats }>('/warden/complaints/stats');
  },

  // Admin APIs
  getAdminComplaints(
    filters?: ComplaintFiltersPayload
  ): Promise<{ complaints: MaintenanceComplaint[] }> {
    return apiRequest<{ complaints: MaintenanceComplaint[] }>(
      `/admin/complaints${toQueryString(filters)}`
    );
  },

  getAdminStats(): Promise<{ stats: AdminComplaintStats }> {
    return apiRequest<{ stats: AdminComplaintStats }>('/admin/complaints/stats');
  },

  getAdminAnalytics(): Promise<AdminComplaintAnalytics> {
    return apiRequest<AdminComplaintAnalytics>('/admin/complaints/analytics');
  },

  // Shared Warden/Admin management operations (routed by role prefix)
  assignStaff(
    scopeRole: 'warden' | 'admin',
    id: string,
    staffId: string,
    remarks?: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/assign`,
      { method: 'POST', body: { staffId, remarks } }
    );
  },

  unassignStaff(
    scopeRole: 'warden' | 'admin',
    id: string,
    remarks?: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/unassign`,
      { method: 'POST', body: { remarks } }
    );
  },

  updateStatus(
    scopeRole: 'warden' | 'admin',
    id: string,
    status: ComplaintStatus,
    reason?: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: { status, reason } }
    );
  },

  updatePriority(
    scopeRole: 'warden' | 'admin',
    id: string,
    priority: ComplaintPriority
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/priority`,
      { method: 'PATCH', body: { priority } }
    );
  },

  addInternalNote(
    scopeRole: 'warden' | 'admin',
    id: string,
    note: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/notes`,
      { method: 'POST', body: { note } }
    );
  },

  addOfficialUpdate(
    scopeRole: 'warden' | 'admin',
    id: string,
    message: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/updates`,
      { method: 'POST', body: { message } }
    );
  },

  resolve(
    scopeRole: 'warden' | 'admin',
    id: string,
    payload: { summary: string; workPerformed: string; materialsUsed?: string }
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/resolve`,
      { method: 'POST', body: payload }
    );
  },

  reject(
    scopeRole: 'warden' | 'admin',
    id: string,
    reason: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/reject`,
      { method: 'POST', body: { reason } }
    );
  },

  escalate(
    scopeRole: 'warden' | 'admin',
    id: string,
    reason: string
  ): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(
      `/${scopeRole}/complaints/${encodeURIComponent(id)}/escalate`,
      { method: 'POST', body: { reason } }
    );
  },
};
