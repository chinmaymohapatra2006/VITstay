import {
  StudentDashboardData,
  StudentProfileData,
  StudentRoomData,
  UnifiedStudentRequest,
} from '../types/dashboard';
import { apiRequest } from './apiClient';

export interface StudentProfileUpdatePayload {
  phone?: string;
  guardianName?: string;
  guardianPhone?: string;
}

export const studentService = {
  getDashboard(): Promise<StudentDashboardData> {
    return apiRequest<StudentDashboardData>('/dashboard/student');
  },

  getProfile(): Promise<StudentProfileData> {
    return apiRequest<StudentProfileData>('/student/profile');
  },

  updateProfile(payload: StudentProfileUpdatePayload): Promise<StudentProfileData> {
    return apiRequest<StudentProfileData>('/student/profile', {
      method: 'PATCH',
      body: payload,
    });
  },

  getRoom(): Promise<StudentRoomData> {
    return apiRequest<StudentRoomData>('/student/room');
  },

  getRequests(filters?: { status?: string; type?: string }): Promise<{
    requests: UnifiedStudentRequest[];
  }> {
    const params = new URLSearchParams();
    if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
    if (filters?.type && filters.type !== 'all') params.set('type', filters.type);
    const qs = params.toString();
    return apiRequest<{ requests: UnifiedStudentRequest[] }>(
      `/student/requests${qs ? `?${qs}` : ''}`
    );
  },
};
