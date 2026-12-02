import {
  Announcement,
  LeaveRequest,
  LeaveType,
  MaintenanceComplaint,
  MessOverview,
  NotificationItem,
  VisitorRequest,
} from '../types/services';
import { apiRequest } from './apiClient';

export const serviceDataService = {
  getComplaints(): Promise<{ complaints: MaintenanceComplaint[] }> {
    return apiRequest<{ complaints: MaintenanceComplaint[] }>('/complaints');
  },

  getComplaintById(id: string): Promise<{ complaint: MaintenanceComplaint }> {
    return apiRequest<{ complaint: MaintenanceComplaint }>(`/complaints/${encodeURIComponent(id)}`);
  },

  getLeaveRequests(): Promise<{ leaveRequests: LeaveRequest[] }> {
    return apiRequest<{ leaveRequests: LeaveRequest[] }>('/leave-requests');
  },

  createLeaveRequest(payload: {
    leaveType: LeaveType;
    fromDate: string;
    toDate: string;
    departureTime?: string;
    returnTime?: string;
    destination: string;
    reason: string;
  }): Promise<{ leaveRequest: LeaveRequest }> {
    return apiRequest<{ leaveRequest: LeaveRequest }>('/leave-requests', {
      method: 'POST',
      body: payload,
    });
  },

  cancelLeaveRequest(id: string): Promise<{ leaveRequest: LeaveRequest }> {
    return apiRequest<{ leaveRequest: LeaveRequest }>(`/leave-requests/${id}/cancel`, {
      method: 'PATCH',
    });
  },

  reviewLeaveRequest(
    id: string,
    payload: { decision: 'approve' | 'reject'; remarks?: string }
  ): Promise<{ leaveRequest: LeaveRequest }> {
    return apiRequest<{ leaveRequest: LeaveRequest }>(`/leave-requests/${id}/review`, {
      method: 'PATCH',
      body: payload,
    });
  },

  createAnnouncement(payload: {
    title: string;
    content: string;
    category?: Announcement['category'];
    priority?: Announcement['priority'];
    targetHostelId?: string;
    pinned?: boolean;
  }): Promise<{ announcement: Announcement }> {
    return apiRequest<{ announcement: Announcement }>('/announcements', {
      method: 'POST',
      body: payload,
    });
  },

  togglePinAnnouncement(id: string): Promise<{ announcement: Announcement }> {
    return apiRequest<{ announcement: Announcement }>(`/announcements/${id}/pin`, {
      method: 'PATCH',
    });
  },

  deleteAnnouncement(id: string): Promise<{ id: string; deleted: boolean }> {
    return apiRequest<{ id: string; deleted: boolean }>(`/announcements/${id}`, {
      method: 'DELETE',
    });
  },

  getVisitors(): Promise<{ visitors: VisitorRequest[] }> {
    return apiRequest<{ visitors: VisitorRequest[] }>('/visitors');
  },

  getMessMenu(): Promise<MessOverview> {
    return apiRequest<MessOverview>('/mess-menu');
  },

  getAnnouncements(filters?: {
    category?: string;
    priority?: string;
    q?: string;
  }): Promise<{ announcements: Announcement[] }> {
    const params = new URLSearchParams();
    if (filters?.category && filters.category !== 'all') params.set('category', filters.category);
    if (filters?.priority && filters.priority !== 'all') params.set('priority', filters.priority);
    if (filters?.q && filters.q.trim()) params.set('q', filters.q.trim());
    const qs = params.toString();
    return apiRequest<{ announcements: Announcement[] }>(
      `/announcements${qs ? `?${qs}` : ''}`
    );
  },

  getNotifications(): Promise<{ notifications: NotificationItem[] }> {
    return apiRequest<{ notifications: NotificationItem[] }>('/notifications');
  },

  markNotificationRead(id: string): Promise<{ notification: NotificationItem }> {
    return apiRequest<{ notification: NotificationItem }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead(): Promise<{ notifications: NotificationItem[] }> {
    return apiRequest<{ notifications: NotificationItem[] }>('/notifications/read-all', {
      method: 'PATCH',
    });
  },
};
