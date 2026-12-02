import {
  BarChart3,
  BedDouble,
  Bell,
  Bot,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  DoorOpen,
  LayoutDashboard,
  LucideIcon,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Settings,
  UserCheck,
  UserCircle,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { UserRole } from '../../types/auth';

export interface NavItemConfig {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: string;
}

export const PORTAL_NAVIGATION: Record<UserRole, NavItemConfig[]> = {
  student: [
    { id: 'stu-dashboard', label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { id: 'stu-profile', label: 'My Profile', to: '/student/profile', icon: UserCircle },
    { id: 'stu-room', label: 'My Room', to: '/student/room', icon: BedDouble },
    {
      id: 'stu-complaints',
      label: 'Complaints & Maintenance',
      to: '/student/complaints',
      icon: Wrench,
    },
    { id: 'stu-leave', label: 'Leave / Outpass', to: '/student/leave-outpass', icon: DoorOpen },
    { id: 'stu-visitors', label: 'Visitors', to: '/student/visitors', icon: UserCheck },
    { id: 'stu-requests', label: 'My Requests', to: '/student/requests', icon: ClipboardList },
    { id: 'stu-mess', label: 'Mess Menu', to: '/student/mess-menu', icon: UtensilsCrossed },
    { id: 'stu-announcements', label: 'Announcements', to: '/student/announcements', icon: Megaphone },
    {
      id: 'stu-assistant',
      label: 'AI Hostel Assistant',
      to: '/student/ai-assistant',
      icon: Bot,
      badge: 'AI',
    },
  ],
  warden: [
    { id: 'war-dashboard', label: 'Dashboard', to: '/warden/dashboard', icon: LayoutDashboard },
    { id: 'war-students', label: 'Students', to: '/warden/students', icon: Users },
    { id: 'war-rooms', label: 'Room Management', to: '/warden/rooms', icon: BedDouble },
    { id: 'war-complaints', label: 'Complaints', to: '/warden/complaints', icon: Wrench },
    {
      id: 'war-approvals',
      label: 'Leave Approvals',
      to: '/warden/leave-approvals',
      icon: CalendarClock,
    },
    { id: 'war-visitors', label: 'Visitor Management', to: '/warden/visitors', icon: UserCheck },
    { id: 'war-mess', label: 'Mess Management', to: '/warden/mess', icon: UtensilsCrossed },
    {
      id: 'war-announcements',
      label: 'Announcements',
      to: '/warden/announcements',
      icon: Megaphone,
    },
    { id: 'war-analytics', label: 'Analytics', to: '/warden/analytics', icon: BarChart3 },
  ],
  admin: [
    { id: 'adm-dashboard', label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { id: 'adm-users', label: 'User Management', to: '/admin/users', icon: Users },
    { id: 'adm-hostels', label: 'Hostels', to: '/admin/hostels', icon: Building2 },
    {
      id: 'adm-allocations',
      label: 'Rooms & Allocations',
      to: '/admin/rooms-allocations',
      icon: BedDouble,
    },
    { id: 'adm-complaints', label: 'Complaints', to: '/admin/complaints', icon: Wrench },
    { id: 'adm-leaves', label: 'Leave Requests', to: '/admin/leave-requests', icon: ClipboardList },
    { id: 'adm-visitors', label: 'Visitors', to: '/admin/visitors', icon: UserCheck },
    { id: 'adm-mess', label: 'Mess Management', to: '/admin/mess', icon: UtensilsCrossed },
    {
      id: 'adm-announcements',
      label: 'Announcements',
      to: '/admin/announcements',
      icon: Megaphone,
    },
    {
      id: 'adm-analytics',
      label: 'Analytics & Reports',
      to: '/admin/analytics',
      icon: BarChart3,
    },
    { id: 'adm-settings', label: 'System Settings', to: '/admin/settings', icon: Settings },
  ],
  staff: [
    { id: 'stf-dashboard', label: 'Dashboard', to: '/staff/dashboard', icon: LayoutDashboard },
    { id: 'stf-tasks', label: 'My Tasks', to: '/staff/tasks', icon: Wrench },
    {
      id: 'stf-new',
      label: 'New Assignments',
      to: '/staff/tasks?filter=new',
      icon: ClipboardCheck,
    },
    {
      id: 'stf-in-progress',
      label: 'In Progress',
      to: '/staff/tasks?filter=in_progress',
      icon: PlayCircle,
    },
    {
      id: 'stf-on-hold',
      label: 'On Hold',
      to: '/staff/tasks?filter=on_hold',
      icon: PauseCircle,
    },
    {
      id: 'stf-completed',
      label: 'Completed',
      to: '/staff/tasks?filter=completed',
      icon: CheckCircle2,
    },
    { id: 'stf-workload', label: 'My Workload', to: '/staff/workload', icon: BarChart3 },
    { id: 'stf-notifications', label: 'Notifications', to: '/staff/notifications', icon: Bell },
    { id: 'stf-profile', label: 'My Profile', to: '/staff/profile', icon: UserCircle },
  ],
};
