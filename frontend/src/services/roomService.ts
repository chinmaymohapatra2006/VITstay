import { apiRequest } from './apiClient';
import {
  AllocationRecord,
  EnrichedRoom,
  Hostel,
  RoomChangeRequest,
  RoomStatus,
  RoomType,
} from '../types';

export interface RoomOccupancyAnalytics {
  summary: {
    totalHostels: number;
    totalRooms: number;
    totalCapacity: number;
    occupiedBeds: number;
    availableBeds: number;
    occupancyRate: number;
    maintenanceRooms: number;
    pendingRoomChanges: number;
  };
  hostelBreakdown: {
    hostelId: string;
    hostelCode: string;
    hostelName: string;
    category: 'Men' | 'Women';
    status: string;
    totalRooms: number;
    totalCapacity: number;
    occupiedBeds: number;
    availableBeds: number;
    occupiedRooms: number;
    partialRooms: number;
    availableRooms: number;
    maintenanceRooms: number;
    occupancyRate: number;
  }[];
  byRoomType: {
    type: RoomType;
    rooms: number;
    totalCapacity: number;
    occupiedBeds: number;
    availableBeds: number;
  }[];
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== 'all') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const roomService = {
  getDetailedRooms(filters?: {
    hostelId?: string;
    buildingId?: string;
    status?: string;
    type?: string;
    floor?: string;
    availableOnly?: boolean;
    q?: string;
  }) {
    return apiRequest<{ rooms: EnrichedRoom[] }>(`/rooms/detailed${buildQuery(filters ?? {})}`);
  },

  getAnalytics(hostelId?: string) {
    return apiRequest<RoomOccupancyAnalytics>(`/room-analytics${buildQuery({ hostelId })}`);
  },

  getAllocations(filters?: { hostelId?: string; studentId?: string }) {
    return apiRequest<{ allocations: AllocationRecord[] }>(
      `/allocations${buildQuery(filters ?? {})}`
    );
  },

  getRoomChanges(filters?: { status?: string; hostelId?: string; q?: string }) {
    return apiRequest<{ roomChangeRequests: RoomChangeRequest[] }>(
      `/room-changes${buildQuery(filters ?? {})}`
    );
  },

  submitRoomChange(payload: {
    preferredHostelId?: string;
    preferredRoomId?: string;
    preferredRoomType?: RoomType;
    reason: string;
  }) {
    return apiRequest<{ roomChangeRequest: RoomChangeRequest }>('/room-changes', {
      method: 'POST',
      body: payload,
    });
  },

  cancelRoomChange(requestId: string) {
    return apiRequest<{ roomChangeRequest: RoomChangeRequest }>(
      `/room-changes/${requestId}/cancel`,
      { method: 'PATCH' }
    );
  },

  reviewRoomChange(
    requestId: string,
    payload: {
      decision: 'under_review' | 'approve' | 'reject';
      targetRoomId?: string;
      bedNumber?: string;
      remarks?: string;
      rejectionReason?: string;
    }
  ) {
    return apiRequest<{ roomChangeRequest: RoomChangeRequest }>(
      `/room-changes/${requestId}/review`,
      { method: 'PATCH', body: payload }
    );
  },

  setRoomMaintenance(roomId: string, maintenance: boolean, note?: string) {
    return apiRequest<{ room: EnrichedRoom }>(`/rooms/${roomId}/maintenance`, {
      method: 'PATCH',
      body: { maintenance, note },
    });
  },

  createHostel(payload: {
    code: string;
    name: string;
    category: 'Men' | 'Women';
    totalFloors: number;
    messHallName: string;
    location?: string;
    facilities?: string[];
    initialBuildingName?: string;
    status?: 'operational' | 'maintenance';
  }) {
    return apiRequest<{ hostel: Hostel }>('/admin/hostels', {
      method: 'POST',
      body: payload,
    });
  },

  updateHostel(
    hostelId: string,
    payload: Partial<
      Pick<
        Hostel,
        'name' | 'status' | 'messHallName' | 'totalFloors' | 'wardenName' | 'location' | 'facilities'
      >
    >
  ) {
    return apiRequest<{ hostel: Hostel }>(`/admin/hostels/${hostelId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  addBuilding(hostelId: string, payload: { name: string; floors: number; capacity?: number }) {
    return apiRequest<{ hostel: Hostel }>(`/admin/hostels/${hostelId}/buildings`, {
      method: 'POST',
      body: payload,
    });
  },

  updateBuilding(
    hostelId: string,
    buildingId: string,
    payload: { name?: string; floors?: number; active?: boolean }
  ) {
    return apiRequest<{ hostel: Hostel }>(
      `/admin/hostels/${hostelId}/buildings/${buildingId}`,
      { method: 'PATCH', body: payload }
    );
  },

  createRoom(payload: {
    hostelId: string;
    buildingId: string;
    roomNumber: string;
    floor: number;
    type: RoomType;
    capacity: number;
    amenities?: string[];
  }) {
    return apiRequest<{ room: EnrichedRoom }>('/admin/rooms', {
      method: 'POST',
      body: payload,
    });
  },

  updateRoom(
    roomId: string,
    payload: {
      roomNumber?: string;
      floor?: number;
      type?: RoomType;
      capacity?: number;
      status?: RoomStatus;
      amenities?: string[];
      active?: boolean;
    }
  ) {
    return apiRequest<{ room: EnrichedRoom }>(`/admin/rooms/${roomId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteOrDeactivateRoom(roomId: string, mode: 'deactivate' | 'delete' = 'deactivate') {
    return apiRequest<{ roomId: string; mode: string; active: boolean }>(
      `/admin/rooms/${roomId}?mode=${mode}`,
      { method: 'DELETE' }
    );
  },

  allocateStudent(payload: {
    studentId: string;
    targetRoomId: string;
    bedNumber?: string;
    remarks?: string;
  }) {
    return apiRequest<{ allocation: AllocationRecord }>('/admin/allocations', {
      method: 'POST',
      body: payload,
    });
  },

  releaseStudentAllocation(studentId: string, remarks?: string) {
    return apiRequest<{ allocation: AllocationRecord }>('/admin/allocations/release', {
      method: 'POST',
      body: { studentId, remarks },
    });
  },
};
