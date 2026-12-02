import { apiRequest } from './apiClient';
import {
  ActivityLog,
  ComplaintAssignmentRecord,
  ComplaintCategory,
  ComplaintComment,
  ComplaintInternalNote,
  ComplaintPriority,
  ComplaintResolutionDetails,
  ComplaintStatus,
  ComplaintStatusHistoryEntry,
  NotificationItem,
  PublicUser,
  StaffMember,
} from '../types';

export interface StaffTask {
  id: string;
  ticketCode: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  hostelId: string;
  hostelName: string;
  buildingName: string;
  floor: number;
  roomId: string;
  roomNumber: string;
  location: string;
  studentName: string;
  registrationNumber: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  assignedStaffTrade?: string;
  assignedBy: string;
  assignedAt: string;
  wardenInstructions?: string;
  dueAt: string;
  isOverdue: boolean;
  escalated: boolean;
  escalationReason?: string;
  reopenedCount: number;
  lastReopenReason?: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  startedAt?: string;
  startedBy?: string;
  holdReason?: string;
  holdDetails?: string;
  holdExpectedResumeDate?: string;
  holdTimestamp?: string;
  resolutionSubmittedAt?: string;
  resolutionSubmittedBy?: string;
  wardenReviewRemarks?: string;
  completedAt?: string;
  resolutionNotes?: string;
  resolutionDetails?: ComplaintResolutionDetails;
  comments: ComplaintComment[];
  internalNotes: ComplaintInternalNote[];
  assignmentHistory: ComplaintAssignmentRecord[];
  statusHistory: ComplaintStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface StaffDashboardData {
  staff: StaffMember;
  assignedHostels: { id: string; code: string; name: string }[];
  unreadNotifications: number;
  stats: {
    totalAssigned: number;
    newUnacknowledged: number;
    acknowledged: number;
    pending: number;
    inProgress: number;
    onHold: number;
    resolutionSubmitted: number;
    completed: number;
    highPriority: number;
    overdue: number;
  };
  todaysTasks: StaffTask[];
  priorityTasks: StaffTask[];
  recentAssignments: StaffTask[];
  recentActivity: ActivityLog[];
}

export interface StaffWorkloadData {
  summary: {
    totalAssignments: number;
    activeAssignments: number;
    completedAssignments: number;
    onHoldCount: number;
    highPriorityCount: number;
    overdueCount: number;
    completedThisWeek: number;
    averageCompletionHours: number | null;
  };
  byStatus: { status: string; key: string; count: number }[];
  byPriority: { priority: string; key: string; count: number }[];
}

export interface StaffProfileData {
  user: PublicUser;
  staff: StaffMember;
  assignedHostels: { id: string; code: string; name: string }[];
  workloadSummary?: StaffWorkloadData['summary'];
}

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

export const staffService = {
  getDashboard() {
    return apiRequest<StaffDashboardData>('/staff/dashboard');
  },

  getTasks(filters?: {
    status?: string;
    priority?: string;
    category?: string;
    hostelId?: string;
    overdueOnly?: boolean;
    q?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return apiRequest<{ tasks: StaffTask[] }>(`/staff/tasks${buildQuery(filters ?? {})}`);
  },

  getTaskDetail(idOrCode: string) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}`);
  },

  getTaskHistory(idOrCode: string) {
    return apiRequest<{
      ticketCode: string;
      statusHistory: ComplaintStatusHistoryEntry[];
      assignmentHistory: ComplaintAssignmentRecord[];
    }>(`/staff/tasks/${idOrCode}/history`);
  },

  acknowledgeTask(idOrCode: string, note?: string) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/acknowledge`, {
      method: 'POST',
      body: { note },
    });
  },

  startTask(idOrCode: string, note?: string) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/start`, {
      method: 'POST',
      body: { note },
    });
  },

  addProgressNote(idOrCode: string, note: string, visibleToStudent = false) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/progress`, {
      method: 'POST',
      body: { note, visibleToStudent },
    });
  },

  holdTask(
    idOrCode: string,
    payload: { reason: string; details?: string; expectedResumeDate?: string }
  ) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/hold`, {
      method: 'POST',
      body: payload,
    });
  },

  resumeTask(idOrCode: string, note?: string) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/resume`, {
      method: 'POST',
      body: { note },
    });
  },

  submitResolution(
    idOrCode: string,
    payload: { summary: string; workPerformed: string; materialsUsed?: string; remarks?: string }
  ) {
    return apiRequest<{ task: StaffTask }>(`/staff/tasks/${idOrCode}/resolution`, {
      method: 'POST',
      body: payload,
    });
  },

  getWorkload() {
    return apiRequest<StaffWorkloadData>('/staff/workload');
  },

  getNotifications() {
    return apiRequest<{ notifications: NotificationItem[] }>('/staff/notifications');
  },

  markNotificationRead(id: string) {
    return apiRequest<{ notification: NotificationItem }>(`/staff/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead() {
    return apiRequest<{ notifications: NotificationItem[] }>('/staff/notifications/read-all', {
      method: 'POST',
    });
  },

  getProfile() {
    return apiRequest<StaffProfileData>('/staff/profile');
  },

  updateProfile(payload: { phone?: string; availability?: 'available' | 'busy' | 'off_duty' }) {
    return apiRequest<StaffProfileData>('/staff/profile', {
      method: 'PATCH',
      body: payload,
    });
  },
};
