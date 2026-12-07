import { ChevronLeft, ChevronRight, LogOut, ShieldCheck, X } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { getRoleLabel } from '../../config/roles';
import { PublicUser, UserRole } from '../../types/auth';
import { Logo } from '../common/Logo';
import { NavItemConfig } from './navigationConfig';

interface SidebarProps {
  role: UserRole;
  user: PublicUser;
  navItems: NavItemConfig[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onRequestLogout: () => void;
}

const portalTheme: Record<
  UserRole,
  { sidebarBg: string; rolePill: string; activeItem: string }
> = {
  student: {
    sidebarBg: 'bg-slate-900',
    rolePill: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
    activeItem: 'bg-indigo-600 text-white shadow-sm',
  },
  warden: {
    sidebarBg: 'bg-slate-900',
    rolePill: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    activeItem: 'bg-sky-600 text-white shadow-sm',
  },
  admin: {
    sidebarBg: 'bg-slate-950',
    rolePill: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
    activeItem: 'bg-indigo-600 text-white shadow-sm',
  },
  staff: {
    sidebarBg: 'bg-slate-900',
    rolePill: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
    activeItem: 'bg-emerald-600 text-white shadow-sm',
  },
};

export function Sidebar({
  role,
  user,
  navItems,
  mobileOpen,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
  onRequestLogout,
}: SidebarProps) {
  const theme = portalTheme[role];
  const location = useLocation();
  const activeFilter = new URLSearchParams(location.search).get('filter');

  const isQueryAwareActive = (itemTo: string, routerActive: boolean): boolean => {
    const [targetPath, targetQuery] = itemTo.split('?');
    if (targetQuery) {
      const targetFilter = new URLSearchParams(targetQuery).get('filter');
      return (
        location.pathname === targetPath &&
        (targetFilter !== null ? activeFilter === targetFilter : location.search === `?${targetQuery}`)
      );
    }
    const hasFilterSiblings = navItems.some((n) => n.to.startsWith(`${targetPath}?filter=`));
    if (hasFilterSiblings) {
      return routerActive && !activeFilter;
    }
    return routerActive;
  };

  const renderSidebarContent = (isCollapsed: boolean) => (
    <div className={`flex h-full flex-col ${theme.sidebarBg} text-slate-200`}>
      <div
        className={`flex items-center border-b border-white/10 py-4 ${
          isCollapsed ? 'justify-center px-3' : 'justify-between px-5'
        }`}
      >
        {isCollapsed ? (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white font-bold text-sm">
            VS
          </div>
        ) : (
          <Logo variant="light" showTagline />
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className={`border-b border-white/10 flex items-center ${
          isCollapsed ? 'justify-center px-2 py-3' : 'justify-between px-4 py-3'
        }`}
      >
        {!isCollapsed && (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${theme.rolePill}`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{getRoleLabel(user.role)} Portal</span>
          </div>
        )}
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Sidebar Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.to}
              onClick={onCloseMobile}
              title={isCollapsed ? item.label : undefined}
              className={({ isActive }) => {
                const resolvedActive = isQueryAwareActive(item.to, isActive);
                return `group flex items-center ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                } rounded-xl py-2.5 text-sm font-medium transition-colors ${
                  resolvedActive
                    ? theme.activeItem
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`;
              }}
            >
              <span className={`flex items-center ${isCollapsed ? '' : 'gap-3 min-w-0'}`}>
                <Icon className="h-4 w-4 shrink-0 opacity-90" />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!isCollapsed && item.badge && (
                <span className="ml-2 shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-200">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onRequestLogout}
          title={isCollapsed ? 'Sign Out' : undefined}
          className={`flex w-full items-center ${
            isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
          } rounded-xl py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile & Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
