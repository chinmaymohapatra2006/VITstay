import { Request } from 'express';
export * from './assistant.js';

export type PrimaryLoginRole = 'student' | 'warden' | 'admin';
export type UserRole = PrimaryLoginRole | 'staff';

export type Permission =
  | 'dashboard:student:read'
  | 'dashboard:warden:read'
  | 'dashboard:admin:read'
  | 'dashboard:staff:read'
  | 'profile:self:read'
  | 'profile:self:update'
  | 'room:self:read'
  | 'hostel:scoped:read'
  | 'hostel:all:read'
  | 'hostel:all:manage'
  | 'room:scoped:read'
  | 'room:all:read'
  | 'room:all:manage'
  | 'student:scoped:read'
  | 'student:all:read'
  | 'student:all:manage'
  | 'user:all:read'
  | 'user:all:manage'
  | 'complaint:self:read'
  | 'complaint:self:create'
  | 'complaint:scoped:read'
  | 'complaint:scoped:manage'
  | 'complaint:all:read'
  | 'complaint:all:manage'
  | 'complaint:assigned:read'
  | 'complaint:assigned:update'
  | 'leave:self:read'
  | 'leave:self:create'
  | 'leave:scoped:read'
  | 'leave:scoped:manage'
  | 'leave:all:read'
  | 'leave:all:manage'
  | 'visitor:self:read'
  | 'visitor:self:create'
  | 'visitor:scoped:read'
  | 'visitor:scoped:manage'
  | 'visitor:all:read'
  | 'visitor:all:manage'
  | 'mess:read'
  | 'mess:manage'
  | 'announcement:read'
  | 'announcement:scoped:create'
  | 'announcement:all:create'
  | 'notification:self:read'
  | 'analytics:scoped:read'
  | 'analytics:all:read'
  | 'settings:manage';

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  password: string; // Demo only - never returned to client
  fullName: string;
  role: UserRole;
  phone: string;
  department?: string;
  avatarInitials: string;
  status: 'active' | 'inactive';
  // Student-specific references
  studentId?: string;
  registrationNumber?: string;
  program?: string;
  yearOfStudy?: number;
  hostelId?: string;
  roomId?: string;
  // Warden-specific references
  wardenId?: string;
  assignedHostelIds?: string[];
  designation?: string;
  // Staff-specific references
  staffId?: string;
  staffCode?: string;
  specialty?: StaffSpecialty;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, 'password'> & {
  permissions: readonly Permission[];
};

export interface AuthSession {
  token: string;
  userId: string;
  role: UserRole;
  createdAt: number;
  expiresAt: number;
}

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
  actorRole: UserRole;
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
  reviewedByRole?: UserRole;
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

export type StaffSpecialty =
  | 'Electrical'
  | 'Plumbing'
  | 'Cleaning & Hygiene'
  | 'Furniture'
  | 'Internet & Connectivity'
  | 'Security & Safety'
  | 'General Maintenance';

export interface StaffMember {
  id: string;
  staffCode: string;
  fullName: string;
  roleTitle: string;
  specialty: StaffSpecialty;
  assignedHostelIds: string[];
  phone: string;
  shift: 'Morning' | 'Evening' | 'Night';
  availability: 'available' | 'busy' | 'off_duty';
  active: boolean;
}

export type ComplaintCategory =
  | 'Electrical'
  | 'Plumbing'
  | 'Cleaning & Hygiene'
  | 'Furniture'
  | 'Internet & Connectivity'
  | 'Security & Safety'
  | 'Other';
export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ComplaintStatus =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'acknowledged'
  | 'in_progress'
  | 'on_hold'
  | 'resolution_submitted'
  | 'resolved'
  | 'closed'
  | 'rejected';

export interface ComplaintStatusHistoryEntry {
  id: string;
  status: ComplaintStatus;
  label: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole;
  note?: string;
}

export interface ComplaintComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  kind: 'student_comment' | 'official_update';
  createdAt: string;
}

export interface ComplaintInternalNote {
  id: string;
  authorName: string;
  authorRole: UserRole;
  note: string;
  createdAt: string;
}

export interface ComplaintAssignmentRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffTrade: StaffSpecialty;
  assignedBy: string;
  assignedAt: string;
  action: 'assigned' | 'reassigned' | 'unassigned';
  remarks?: string;
}

export interface ComplaintResolutionDetails {
  summary: string;
  workPerformed: string;
  materialsUsed?: string;
  resolvedBy: string;
  resolvedAt: string;
}

export interface MaintenanceComplaint {
  id: string;
  ticketCode: string;
  studentId: string;
  registrationNumber: string;
  studentName: string;
  hostelId: string;
  hostelName: string;
  roomId: string;
  roomNumber: string;
  location: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  assignedStaffTrade?: StaffSpecialty;
  attachmentNote?: string;
  dueAt: string;
  isOverdue?: boolean;
  escalated: boolean;
  escalationReason?: string;
  escalatedBy?: string;
  escalatedAt?: string;
  rejectionReason?: string;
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

export type PublicStudentComplaint = Omit<MaintenanceComplaint, 'internalNotes'>;

export type LeaveType = 'Home Visit' | 'Weekend Outpass' | 'Medical Leave' | 'Academic Event';
export type RequestApprovalStatus = 'pending' | 'approved' | 'rejected' | 'completed' | 'cancelled';

export interface LeaveRequest {
  id: string;
  requestCode: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  departureTime?: string;
  returnTime?: string;
  destination: string;
  reason: string;
  status: RequestApprovalStatus;
  reviewedBy?: string;
  wardenRemarks?: string;
  createdAt: string;
}

export type VisitorStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'checked_in'
  | 'checked_out'
  | 'expired';

export interface VisitorHistoryEntry {
  id: string;
  action: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole;
  note?: string;
}

export interface VisitorRequest {
  id: string;
  visitorCode: string;
  studentId: string;
  studentName: string;
  registrationNumber?: string;
  hostelId: string;
  hostelName: string;
  roomNumber: string;
  visitorName: string;
  relationship: string;
  visitorPhone: string;
  visitDate: string;
  expectedArrivalTime?: string;
  expectedDepartureTime?: string;
  timeSlot: string;
  visitorCount?: number;
  organization?: string;
  vehicleInfo?: string;
  purpose: string;
  notes?: string;
  status: VisitorStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  approvalDetails?: string;
  rejectionReason?: string;
  actualCheckInAt?: string;
  checkInActor?: string;
  actualCheckOutAt?: string;
  checkOutActor?: string;
  history?: VisitorHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
}

export interface MessMeal {
  mealType: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  timing: string;
  items: string[];
  dietaryTags?: string[];
  specialNote?: string;
  updatedAt?: string;
}

export interface MessMenuDay {
  day: string;
  meals: MessMeal[];
  publicationStatus?: 'published' | 'draft';
  messScope?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MessOverview {
  messHallName: string;
  timings: { mealType: string; timing: string }[];
  todayDay: string;
  todayMenu: MessMeal[];
  weeklyMenu: MessMenuDay[];
  demoNotice?: string;
  allergenNotice?: string;
}

export interface MessFeedback {
  id: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  hostelId: string;
  hostelName: string;
  messHallName: string;
  date: string;
  mealType: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'General' | 'Maintenance' | 'Mess' | 'Security' | 'Events';
  priority: 'normal' | 'important' | 'urgent';
  targetHostelId: string | 'all';
  targetHostelName: string;
  authorName: string;
  authorRole: UserRole;
  publishedAt: string;
  pinned?: boolean;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  targetRole?: UserRole;
  targetHostelId?: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  hostelId: string | 'system';
  hostelName: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  category: 'auth' | 'leave' | 'complaint' | 'visitor' | 'room' | 'mess' | 'announcement';
  timestamp: string;
}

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

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
  authToken?: string;
}
