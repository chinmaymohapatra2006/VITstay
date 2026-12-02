import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { StaffLayout } from '../layouts/StaffLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { WardenLayout } from '../layouts/WardenLayout';
import { AdminAnalyticsPage } from '../pages/admin/AdminAnalyticsPage';
import { AdminComplaintsPage } from '../pages/admin/AdminComplaintsPage';
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminHostelsPage } from '../pages/admin/AdminHostelsPage';
import { AdminMessPage } from '../pages/admin/AdminMessPage';
import { AdminRoomsAllocationsPage } from '../pages/admin/AdminRoomsAllocationsPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminVisitorsPage } from '../pages/admin/AdminVisitorsPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { AnnouncementsManagePage } from '../pages/common/AnnouncementsManagePage';
import { LeaveApprovalsPanel } from '../pages/common/LeaveApprovalsPanel';
import { NotFoundPage } from '../pages/common/NotFoundPage';
import { UnauthorizedPage } from '../pages/common/UnauthorizedPage';
import { StaffDashboard } from '../pages/staff/StaffDashboard';
import { StaffLoginPage } from '../pages/staff/StaffLoginPage';
import { StaffNotificationsPage } from '../pages/staff/StaffNotificationsPage';
import { StaffProfilePage } from '../pages/staff/StaffProfilePage';
import { StaffTaskDetailPage } from '../pages/staff/StaffTaskDetailPage';
import { StaffTasksPage } from '../pages/staff/StaffTasksPage';
import { StaffWorkloadPage } from '../pages/staff/StaffWorkloadPage';
import { StudentAnnouncementsPage } from '../pages/student/StudentAnnouncementsPage';
import { StudentAssistantPage } from '../pages/student/StudentAssistantPage';
import { StudentComplaintsPage } from '../pages/student/StudentComplaintsPage';
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { StudentLeavePage } from '../pages/student/StudentLeavePage';
import { StudentMessPage } from '../pages/student/StudentMessPage';
import { StudentProfilePage } from '../pages/student/StudentProfilePage';
import { StudentRequestsPage } from '../pages/student/StudentRequestsPage';
import { StudentRoomPage } from '../pages/student/StudentRoomPage';
import { StudentVisitorsPage } from '../pages/student/StudentVisitorsPage';
import { WardenAnalyticsPage } from '../pages/warden/WardenAnalyticsPage';
import { WardenComplaintsPage } from '../pages/warden/WardenComplaintsPage';
import { WardenDashboard } from '../pages/warden/WardenDashboard';
import { WardenMessPage } from '../pages/warden/WardenMessPage';
import { WardenRoomsPage } from '../pages/warden/WardenRoomsPage';
import { WardenStudentsPage } from '../pages/warden/WardenStudentsPage';
import { WardenVisitorsPage } from '../pages/warden/WardenVisitorsPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRedirect } from './RoleRedirect';

export function AppRouter() {
  return (
    <Routes>
      {/* Root & Public Routes */}
      <Route path="/" element={<RoleRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Student Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="room" element={<StudentRoomPage />} />
          <Route path="complaints" element={<StudentComplaintsPage />} />
          <Route path="leave-outpass" element={<StudentLeavePage />} />
          <Route path="visitors" element={<StudentVisitorsPage />} />
          <Route path="requests" element={<StudentRequestsPage />} />
          <Route path="mess-menu" element={<StudentMessPage />} />
          <Route path="announcements" element={<StudentAnnouncementsPage />} />
          <Route path="ai-assistant" element={<StudentAssistantPage />} />
        </Route>
      </Route>

      {/* Warden Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['warden']} />}>
        <Route path="/warden" element={<WardenLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<WardenDashboard />} />
          <Route path="students" element={<WardenStudentsPage />} />
          <Route path="rooms" element={<WardenRoomsPage />} />
          <Route path="complaints" element={<WardenComplaintsPage />} />
          <Route
            path="leave-approvals"
            element={
              <LeaveApprovalsPanel
                portalLabel="Warden Portal"
                dashboardPath="/warden/dashboard"
                subtitle="Approve or reject outpass requests from residents in your assigned hostel"
              />
            }
          />
          <Route path="visitors" element={<WardenVisitorsPage />} />
          <Route path="mess" element={<WardenMessPage />} />
          <Route
            path="announcements"
            element={
              <AnnouncementsManagePage
                portalLabel="Warden Portal"
                dashboardPath="/warden/dashboard"
                isAdmin={false}
              />
            }
          />
          <Route path="analytics" element={<WardenAnalyticsPage />} />
        </Route>
      </Route>

      {/* Staff / Operations Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="tasks" element={<StaffTasksPage />} />
          <Route path="tasks/:id" element={<StaffTaskDetailPage />} />
          <Route path="workload" element={<StaffWorkloadPage />} />
          <Route path="notifications" element={<StaffNotificationsPage />} />
          <Route path="profile" element={<StaffProfilePage />} />
        </Route>
      </Route>

      {/* Admin Portal Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="hostels" element={<AdminHostelsPage />} />
          <Route path="rooms-allocations" element={<AdminRoomsAllocationsPage />} />
          <Route path="complaints" element={<AdminComplaintsPage />} />
          <Route
            path="leave-requests"
            element={
              <LeaveApprovalsPanel
                portalLabel="Admin Portal"
                dashboardPath="/admin/dashboard"
                subtitle="Campus-wide student outpass and leave approvals"
              />
            }
          />
          <Route path="visitors" element={<AdminVisitorsPage />} />
          <Route path="mess" element={<AdminMessPage />} />
          <Route
            path="announcements"
            element={
              <AnnouncementsManagePage
                portalLabel="Admin Portal"
                dashboardPath="/admin/dashboard"
                isAdmin={true}
              />
            }
          />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      {/* Fallback 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
