import { AdminDashboardData, StudentDashboardData, WardenDashboardData } from '../types/dashboard';
import { apiRequest } from './apiClient';

export const dashboardService = {
  getStudentDashboard(): Promise<StudentDashboardData> {
    return apiRequest<StudentDashboardData>('/dashboard/student');
  },

  getWardenDashboard(): Promise<WardenDashboardData> {
    return apiRequest<WardenDashboardData>('/dashboard/warden');
  },

  getAdminDashboard(): Promise<AdminDashboardData> {
    return apiRequest<AdminDashboardData>('/dashboard/admin');
  },
};
