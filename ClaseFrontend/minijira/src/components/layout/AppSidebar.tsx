import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { cn } from '../../lib/cn';

const navItems = [
  {
    to: '/tickets',
    label: 'Tickets',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="5" width="20" height="14" rx="2"/>
        <path d="M16 5V3M8 5V3M2 10h20"/>
      </svg>
    ),
  },
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5"/>
        <rect x="14" y="3" width="7" height="7" rx="1.5"/>
        <rect x="3" y="14" width="7" height="7" rx="1.5"/>
        <rect x="14" y="14" width="7" height="7" rx="1.5"/>
      </svg>
    ),
  },
];

const adminItems = [
  {
    to: '/admin/users',
    label: 'Usuarios',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4"/>
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
      </svg>
    ),
  },
];

export function AppSidebar() {
  const user     = useAuthStore((s) => s.user);
  const logout   = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    // Layout Layer — bg-surface-container-low, no border (color shift is the boundary)
    <aside className="w-56 shrink-0 bg-brand-surface-container-low flex flex-col h-screen sticky top-0">

      {/* Logo — asymmetric padding: more top/left */}
      <div className="px-6 pt-8 pb-6">
        <span className="text-[1.1rem] font-bold tracking-[-0.02em] text-brand-on-surface">
          Mini Jira
        </span>
        <p className="text-[10px] mt-0.5 uppercase tracking-[0.08em] font-semibold text-brand-on-surface-variant">
          Workspace
        </p>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all',
                isActive
                  // Active: Interaction Layer (white on gray — natural lift)
                  ? 'bg-brand-surface-container-lowest text-brand-primary font-semibold shadow-air'
                  : 'text-brand-on-surface-variant hover:bg-brand-surface-container hover:text-brand-on-surface font-medium',
              )
            }
          >
            {icon}
            {label}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            <p className="pt-5 pb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-outline">
              Administración
            </p>
            {adminItems.map(({ to, label, icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all',
                    isActive
                      ? 'bg-brand-surface-container-lowest text-brand-primary font-semibold shadow-air'
                      : 'text-brand-on-surface-variant hover:bg-brand-surface-container hover:text-brand-on-surface font-medium',
                  )
                }
              >
                {icon}
                {label}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User card — no border, bg-shift only */}
      <div className="px-3 pb-6">
        <div className="bg-brand-surface-container rounded-2xl px-3 pt-3 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary-gradient flex items-center justify-center text-[11px] font-bold text-white shrink-0">
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-brand-on-surface truncate">{user?.name}</p>
              <p className="text-[10px] text-brand-on-surface-variant capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-2.5 text-[11px] font-medium text-brand-on-surface-variant hover:text-brand-error transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </div>

    </aside>
  );
}
