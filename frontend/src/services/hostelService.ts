import { PublicUser } from '../types/auth';
import { Hostel, Room, StudentRecord } from '../types/hostel';
import { apiRequest } from './apiClient';

export const hostelService = {
  getHostels(): Promise<{ hostels: Hostel[] }> {
    return apiRequest<{ hostels: Hostel[] }>('/hostels');
  },

  getRooms(hostelId?: string): Promise<{ rooms: Room[] }> {
    const query = hostelId ? `?hostelId=${encodeURIComponent(hostelId)}` : '';
    return apiRequest<{ rooms: Room[] }>(`/rooms${query}`);
  },

  getStudents(hostelId?: string): Promise<{ students: StudentRecord[] }> {
    const query = hostelId ? `?hostelId=${encodeURIComponent(hostelId)}` : '';
    return apiRequest<{ students: StudentRecord[] }>(`/students${query}`);
  },

  getUsers(): Promise<{ users: PublicUser[] }> {
    return apiRequest<{ users: PublicUser[] }>('/users');
  },

  updateUserStatus(id: string, status: 'active' | 'inactive'): Promise<{ user: PublicUser }> {
    return apiRequest<{ user: PublicUser }>(`/users/${id}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },
};
