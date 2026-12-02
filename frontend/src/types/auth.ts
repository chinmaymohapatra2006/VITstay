export type PrimaryLoginRole = 'student' | 'warden' | 'admin';
export type UserRole = PrimaryLoginRole | 'staff';

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string;
  department?: string;
  avatarInitials: string;
  status: 'active' | 'inactive';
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
  specialty?: string;
  createdAt: string;
  permissions: readonly string[];
}

export interface LoginPayload {
  identifier: string;
  password: string;
  role: PrimaryLoginRole;
}

export interface StaffLoginPayload {
  identifier: string;
  password: string;
}

export interface StaffDemoAccountHint {
  staffCode: string;
  fullName: string;
  email: string;
  username: string;
  password: string;
  specialty: string;
  roleTitle: string;
  scopeSummary: string;
}

export interface LoginResponseData {
  token: string;
  expiresAt: string;
  user: PublicUser;
}

export interface DemoAccountHint {
  role: PrimaryLoginRole;
  label: string;
  fullName: string;
  email: string;
  username: string;
  password: string;
  scopeSummary: string;
}
