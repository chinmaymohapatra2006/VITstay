import { ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoleLabel } from '../../config/roles';
import { PublicUser, UserRole } from '../../types/auth';
import { NotificationBell } from '../common/NotificationBell';
import { Avatar, Dropdown, SearchInput } from '../ui';

interface TopbarProps {
  role: UserRole;
  user: PublicUser;
  portalSubtitle: string;
  onOpenMobileMenu: () => void;
  onRequestLogout: () => void;
}

export function Topbar({
  role,
  user,
  portalSubtitle,
  onOpenMobileMenu,
  onRequestLogout,
}: TopbarProps) {
  const [quickSearch, setQuickSearch] = useState('');
  const navigate = useNavigate();

  const avatarTone = role === 'warden' ? 'sky' : role === 'admin' ? 'slate' : 'indigo';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 truncate">
            <span className="sm:hidden">VITStay {role}</span>
            <span className="hidden sm:inline">VITStay {getRoleLabel(user.role)} Workspace</span>
          </p>
          <p className="hidden text-xs text-slate-500 sm:block truncate">{portalSubtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="hidden md:block w-56 lg:w-64">
          <SearchInput
            value={quickSearch}
            onChange={setQuickSearch}
            placeholder="Quick search..."
            onKeyDown={(e) => {
              if (e.key === 'Enter' && quickSearch.trim()) {
                const qParam = encodeURIComponent(quickSearch.trim());
                navigate(role === 'staff' ? `/staff/tasks?q=${qParam}` : `/${role}/announcements?q=${qParam}`);
              }
            }}
          />
        </div>

        <NotificationBell />

        <Dropdown
          trigger={
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-slate-50 transition-colors">
              <Avatar initials={user.avatarInitials} size="sm" tone={avatarTone} />
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900">{user.fullName}</p>
                <p className="text-[11px] text-slate-500">
                  {user.registrationNumber || user.username}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </div>
          }
          items={[
            {
              id: 'dashboard',
              label: 'Portal Dashboard',
              icon: <User className="h-4 w-4 text-slate-500" />,
              onClick: () => navigate(`/${role}/dashboard`),
            },
            {
              id: 'logout',
              label: 'Sign Out',
              icon: <LogOut className="h-4 w-4" />,
              danger: true,
              onClick: onRequestLogout,
            },
          ]}
        />
      </div>
    </header>
  );
}
