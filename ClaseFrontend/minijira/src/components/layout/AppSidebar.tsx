import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { cn } from '../../lib/cn';

const navItems = [
  { to: '/tickets',   label: '🎫 Tickets'   },
  { to: '/dashboard', label: '📊 Dashboard' },
];

const adminItems = [
  { to: '/admin/users', label: '👤 Usuarios' },
];

export function AppSidebar() {
  const user    = useAuthStore((s) => s.user);
  const logout  = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="w-56 shrink-0 border-r border-brand-outline-variant bg-brand-surface-container-lowest flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-brand-outline-variant">
        <span className="text-lg font-bold tracking-tight text-brand-on-surface">Mini Jira</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-surface-container text-brand-on-surface'
                  : 'text-brand-on-surface-variant hover:bg-brand-surface-container-low hover:text-brand-on-surface'
              )
            }
          >
            {label}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            <div className="pt-3 pb-1 px-3 text-[11px] font-semibold text-brand-outline uppercase tracking-[0.05em]">
              Admin
            </div>
            {adminItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-surface-container text-brand-on-surface'
                      : 'text-brand-on-surface-variant hover:bg-brand-surface-container-low hover:text-brand-on-surface'
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="px-4 py-3 border-t border-brand-outline-variant">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-full bg-brand-surface-container-high flex items-center justify-center text-xs font-bold text-brand-on-surface">
            {user?.name?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-brand-on-surface truncate">{user?.name}</p>
            <p className="text-xs text-brand-on-surface-variant truncate">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full text-xs text-left text-brand-on-surface-variant hover:text-brand-error transition-colors py-1"
        >
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
