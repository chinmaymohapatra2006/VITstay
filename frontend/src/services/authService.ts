import {
  DemoAccountHint,
  LoginPayload,
  LoginResponseData,
  PublicUser,
  StaffDemoAccountHint,
  StaffLoginPayload,
} from '../types/auth';
import { apiRequest } from './apiClient';

export const authService = {
  login(payload: LoginPayload): Promise<LoginResponseData> {
    return apiRequest<LoginResponseData>('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuthRedirect: true,
    });
  },

  loginStaff(payload: StaffLoginPayload): Promise<LoginResponseData> {
    return apiRequest<LoginResponseData>('/staff/auth/login', {
      method: 'POST',
      body: payload,
      skipAuthRedirect: true,
    });
  },

  getStaffDemoAccounts(): Promise<{ accounts: StaffDemoAccountHint[] }> {
    return apiRequest<{ accounts: StaffDemoAccountHint[] }>('/staff/auth/demo-accounts', {
      skipAuthRedirect: true,
    });
  },

  logout(): Promise<{ loggedOut: boolean }> {
    return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    });
  },

  getCurrentUser(): Promise<{ user: PublicUser }> {
    return apiRequest<{ user: PublicUser }>('/auth/me', {
      skipAuthRedirect: true,
    });
  },

  getStatus(): Promise<{ authenticated: boolean; user: PublicUser | null }> {
    return apiRequest<{ authenticated: boolean; user: PublicUser | null }>('/auth/status', {
      skipAuthRedirect: true,
    });
  },

  getDemoAccounts(): Promise<{ accounts: DemoAccountHint[] }> {
    return apiRequest<{ accounts: DemoAccountHint[] }>('/auth/demo-accounts', {
      skipAuthRedirect: true,
    });
  },
};
