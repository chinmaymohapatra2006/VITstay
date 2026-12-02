import { PublicUser } from './auth';
import { Hostel, Room, RoommatePreview, StudentRecord } from './hostel';
import {
  ActivityLog,
  Announcement,
  LeaveRequest,
  MaintenanceComplaint,
  MessMenuDay,
  VisitorRequest,
} from './services';

export type UnifiedRequestType = 'maintenance' | 'leave' | 'visitor' | 'room_change';

export interface UnifiedStudentRequest {
  id: string;
  requestCode: string;
  type: UnifiedRequestType;
  categoryLabel: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfileData {
  user: PublicUser;
  student: StudentRecord;
  hostel: Hostel;
  room: Room;
}

export interface StudentRoomData {
  hostel: Hostel;
  buildingName: string;
  room: Room;
  assignedBed: string;
  checkInDate: string;
  roommates: RoommatePreview[];
}

export interface StudentDashboardData {
  student: StudentRecord;
  hostel: Hostel;
  room: Room;
  roommates: RoommatePreview[];
  stats: {
    pendingLeaveRequests: number;
    pendingTotalRequests: number;
    activeComplaints: number;
    upcomingVisitors: number;
    unreadNotifications: number;
    latestLeaveStatus: string;
  };
  pendingRequestsOverview: UnifiedStudentRequest[];
  recentComplaints: MaintenanceComplaint[];
  pendingRequests: LeaveRequest[];
  upcomingVisitorRequests: VisitorRequest[];
  announcements: Announcement[];
  todayMessMenu: MessMenuDay;
}

export interface WardenDashboardData {
  assignedHostels: Hostel[];
  stats: {
    totalStudents: number;
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    occupancyRate: number;
    pendingApprovals: number;
    activeComplaints: number;
    expectedVisitorsToday: number;
  };
  roomDistribution: { label: string; count: number; color: string }[];
  complaintsByCategory: { category: string; count: number }[];
  pendingLeaves: LeaveRequest[];
  recentComplaints: MaintenanceComplaint[];
  recentVisitors: VisitorRequest[];
  announcements: Announcement[];
  recentActivity: ActivityLog[];
}

export interface AdminDashboardData {
  stats: {
    totalHostels: number;
    totalStudents: number;
    totalWardens: number;
    totalRooms: number;
    occupiedRooms: number;
    availableRooms: number;
    overallOccupancyRate: number;
    pendingApprovals: number;
    activeComplaints: number;
  };
  hostelOccupancyBreakdown: {
    hostelId: string;
    hostelCode: string;
    hostelName: string;
    totalRooms: number;
    occupiedRooms: number;
    totalCapacity: number;
    occupiedBeds: number;
    occupancyRate: number;
    activeComplaints: number;
  }[];
  complaintTrends: { status: string; count: number }[];
  recentActivity: ActivityLog[];
  announcements: Announcement[];
}
