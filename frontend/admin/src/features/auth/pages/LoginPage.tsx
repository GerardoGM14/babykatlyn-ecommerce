import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertIcon, EyeIcon, EyeOffIcon, Highlight, RetryIcon, buttonClasses } from '@bk/ui';
import logo from '@/assets/logo.png';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { SessionCheck } from '../components/RequireAuth';
import { useSession } from '../hooks/SessionProvider';

export function LoginPage() {
  const { user, checking, login } = useSession();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (checking) return <SessionCheck />;
  if (user) return <Navigate to={from} replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      const u = await login(String(data.get('email') ?? ''), String(data.get('password') ?? ''));
      toast({ title: `¡Hola, ${u.name}!`, description: 'Entraste al panel de la tienda.' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  const input =
    'h-12 w-full rounded-2xl border-[1.5px] border-linea bg-white px-4 text-[15px] text-cacao placeholder:text-cacao-suave focus:border-rosa focus:outline-none';

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="flex w-full max-w-[920px] flex-wrap overflow-hidden rounded-4xl border border-linea bg-white">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col justify-between gap-10 bg-rosa-logo p-8 sm:p-10">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="size-12 rounded-full object-cover" />
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-semibold">Baby Katlyn</span>
              <span className="text-xs font-semibold tracking-[0.18em] text-rosa-oscuro uppercase">Panel de tienda</span>
            </span>
          </div>
          <div>
            <h1 className="text-[clamp(28px,3.4vw,36px)] leading-[1.15] font-semibold">
              Todo tu catálogo, en un <Highlight>solo lugar</Highlight>
            </h1>
            <p className="mt-3 text-[15px] text-cacao-suave">Productos, fotos, banners y pedidos por WhatsApp.</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="flex min-w-0 flex-[1_1_360px] flex-col gap-5 p-8 sm:p-10" noValidate>
          <div>
            <h2 className="text-2xl font-semibold">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-cacao-suave">Ingresa con tu cuenta del panel.</p>
          </div>

          {error && (
            <p role="alert" className="flex items-center gap-2 rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium text-rosa-oscuro">
              <AlertIcon size={18} /> {error}
            </p>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Correo
            <input name="email" type="email" autoComplete="username" required placeholder="tu@correo.com" className={input} />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Contraseña
            <span className="relative">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className={`${input} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute top-1/2 right-1.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla hover:text-cacao"
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </span>
          </label>

          <button type="submit" disabled={submitting} className={buttonClasses({ className: 'mt-1 w-full' })}>
            {submitting && <RetryIcon size={18} className="animate-spin" />}
            {submitting ? 'Entrando…' : 'Entrar'}
          </button>

          {import.meta.env.DEV && (
            <p className="rounded-2xl bg-osito px-4 py-3 text-[13px] text-cacao-suave">
              Desarrollo: entra con ADMIN_EMAIL y ADMIN_PASSWORD de tu archivo .env.
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
