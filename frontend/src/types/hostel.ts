export interface HostelBuilding {
  id: string;
  name: string;
  floors: number;
  capacity?: number;
  active?: boolean;
}

export interface Hostel {
  id: string;
  code: string;
  name: string;
  category: 'Men' | 'Women';
  totalFloors: number;
  buildings: HostelBuilding[];
  totalRooms: number;
  totalCapacity: number;
  wardenIds: string[];
  wardenName: string;
  messHallName: string;
  status: 'operational' | 'maintenance';
  facilities?: string[];
  location?: string;
}

export type RoomType = 'Single AC' | 'Twin AC' | 'Twin Non-AC' | 'Triple Non-AC';
export type RoomStatus = 'occupied' | 'partial' | 'available' | 'maintenance' | 'inactive';

export interface Room {
  id: string;
  hostelId: string;
  buildingId: string;
  roomNumber: string;
  floor: number;
  type: RoomType;
  capacity: number;
  occupiedCount: number;
  occupantStudentIds: string[];
  status: RoomStatus;
  amenities: string[];
  active?: boolean;
}

export interface EnrichedRoom extends Room {
  hostelName: string;
  hostelCode: string;
  buildingName: string;
  availableBeds: number;
  occupants: {
    studentId: string;
    fullName: string;
    registrationNumber: string;
    bedNumber: string;
    program: string;
    yearOfStudy: number;
  }[];
}

export type AllocationAction = 'allocated' | 'reassigned' | 'room_change_approved' | 'released';

export interface AllocationRecord {
  id: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  hostelId: string;
  hostelName: string;
  roomId: string;
  roomNumber: string;
  bedNumber: string;
  fromHostelId?: string;
  fromHostelName?: string;
  fromRoomId?: string;
  fromRoomNumber?: string;
  action: AllocationAction;
  actorName: string;
  actorRole: string;
  remarks?: string;
  allocatedAt: string;
}

export type RoomChangeStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface RoomChangeRequest {
  id: string;
  requestCode: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  currentHostelId: string;
  currentHostelName: string;
  currentRoomId: string;
  currentRoomNumber: string;
  currentBedNumber: string;
  preferredHostelId?: string;
  preferredHostelName?: string;
  preferredRoomId?: string;
  preferredRoomNumber?: string;
  preferredRoomType?: RoomType;
  reason: string;
  status: RoomChangeStatus;
  reviewedBy?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  rejectionReason?: string;
  allocatedRoomId?: string;
  allocatedRoomNumber?: string;
  allocatedBedNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentRecord {
  id: string;
  userId: string;
  registrationNumber: string;
  fullName: string;
  email: string;
  phone: string;
  program: string;
  yearOfStudy: number;
  hostelId: string;
  roomId: string;
  bedNumber: string;
  guardianName: string;
  guardianPhone: string;
  checkInDate: string;
  feeStatus: 'paid' | 'pending';
  status: 'active' | 'on_leave';
}

export interface RoommatePreview {
  studentId: string;
  fullName: string;
  registrationNumber: string;
  program: string;
  yearOfStudy: number;
  bedNumber: string;
}
