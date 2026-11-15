import { NavLink, useNavigate } from 'react-router-dom';
import { CloseIcon, LogoutIcon, cn } from '@bk/ui';
import logo from '@/assets/logo.png';
import { useSession } from '@/features/auth/hooks/SessionProvider';
import { ROLE_LABELS } from '@/features/auth/model/types';
import { avatarUrl } from '@/shared/lib/avatar';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { navigation } from './navigation';

type Props = {
  /** Solo íconos (escritorio). */
  collapsed: boolean;
  /** Panel abierto en celular. */
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

export function Sidebar({ collapsed, mobileOpen, onCloseMobile }: Props) {
  const { user, logout } = useSession();
  const { toast } = useToast();
  const navigate = useNavigate();
  // En celular siempre se muestra completo.
  const compact = collapsed && !mobileOpen;

  async function onLogout() {
    await logout();
    toast({ title: 'Sesión cerrada', description: 'Hasta pronto.', tone: 'info' });
    navigate('/login', { replace: true });
  }

  return (
    <>
      {/* Fondo del panel en celular */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={cn('fixed inset-0 z-40 bg-cacao/40 lg:hidden', mobileOpen ? 'block' : 'hidden')}
      />

      <aside
        aria-label="Menú del panel"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-linea bg-white transition-[width,transform] duration-200',
          'w-[272px] lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0',
          compact ? 'lg:w-[84px]' : 'lg:w-[264px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Marca */}
        <div className={cn('flex h-16 shrink-0 items-center gap-3 border-b border-linea', compact ? 'justify-center px-2' : 'px-5')}>
          <img src={logo} alt="" className="size-10 shrink-0 rounded-full object-cover" />
          {!compact && (
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-[15.5px] font-semibold">Baby Katlyn</span>
              <span className="truncate text-[11px] font-semibold tracking-[0.16em] text-rosa-oscuro uppercase">Panel</span>
            </span>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="grid size-10 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla lg:hidden"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Navegación */}
        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4">
          {navigation.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              {compact ? (
                <hr className="mx-3 mb-3 border-linea" />
              ) : (
                <p className="mb-1.5 px-3 text-[11px] font-bold tracking-[0.16em] text-cacao-suave uppercase">{group.label}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onCloseMobile}
                      title={compact ? item.label : undefined}
                      aria-label={compact ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-11 items-center gap-3 rounded-2xl text-[14.5px] font-medium transition-colors',
                          compact ? 'justify-center px-0' : 'px-3',
                          isActive ? 'bg-rosa-logo text-rosa-oscuro' : 'text-cacao hover:bg-rosa-niebla',
                        )
                      }
                    >
                      <span className="shrink-0">{item.icon}</span>
                      {!compact && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Usuario y cerrar sesión */}
        {user && (
          <div className={cn('shrink-0 border-t border-linea p-3', compact && 'flex flex-col items-center gap-2')}>
            <div className={cn('flex items-center gap-3', compact ? 'flex-col' : 'rounded-2xl bg-crema p-2.5')}>
              <img
                src={avatarUrl(user.id)}
                alt=""
                width={40}
                height={40}
                title={compact ? `${user.name} · ${ROLE_LABELS[user.role]}` : undefined}
                className="size-10 shrink-0 rounded-full bg-rosa-logo"
              />
              {!compact && (
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-sm font-semibold">{user.name}</span>
                  <span className="truncate text-xs text-cacao-suave">{ROLE_LABELS[user.role]}</span>
                </span>
              )}
              <button
                type="button"
                onClick={onLogout}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="grid size-10 shrink-0 place-items-center rounded-full text-cacao-suave transition-colors hover:bg-rosa-niebla hover:text-rosa-oscuro"
              >
                <LogoutIcon size={19} />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
