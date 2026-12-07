import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { PORTAL_NAVIGATION } from '../components/navigation/navigationConfig';
import { Sidebar } from '../components/navigation/Sidebar';
import { Topbar } from '../components/navigation/Topbar';
import { ConfirmDialog } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { UserRole } from '../types/auth';

interface PortalShellProps {
  role: UserRole;
  portalSubtitle: string;
}

export function PortalShell({ role, portalSubtitle }: PortalShellProps) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!user) return null;

  const navItems = PORTAL_NAVIGATION[role];

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    setIsLoggingOut(false);
    setLogoutModalOpen(false);
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Your VITStay session has been cleared.',
    });
    navigate(role === 'staff' ? '/staff/login' : '/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        role={role}
        user={user}
        navItems={navItems}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onRequestLogout={() => setLogoutModalOpen(true)}
      />

      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Topbar
          role={role}
          user={user}
          portalSubtitle={portalSubtitle}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onRequestLogout={() => setLogoutModalOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        isLoading={isLoggingOut}
        title="Sign out of VITStay?"
        message="You will be signed out of your current portal session and redirected to the login screen."
        confirmLabel="Sign Out"
        variant="primary"
      />
    </div>
  );
}
