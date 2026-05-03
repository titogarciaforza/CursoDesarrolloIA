import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuthStore } from '../store/auth.store';
import { loginSchema, LoginFormValues } from '../schemas/login.schema';

const IS_MOCK = import.meta.env.VITE_MOCK === 'true';

export default function LoginPage() {
  const login    = useAuthStore((s) => s.login);
  const token    = useAuthStore((s) => s.token);
  const navigate = useNavigate();
  const location = useLocation();
  const from     = (location.state as { from?: string })?.from ?? '/tickets';
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => { if (token) navigate(from, { replace: true }); }, [token, navigate, from]);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch {
      toast.error('Credenciales inválidas. Verifica tu email y contraseña.');
    }
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      await login('ana@demo.com', 'demo1234');
      toast.success('Bienvenido al modo demo 🚀');
      navigate(from, { replace: true });
    } catch {
      toast.error('Error en el modo demo.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-background flex items-center justify-center px-4">

      {/* Decorative ambient blob — blue radial glow */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute -top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full opacity-30"
          style={{ background: 'radial-gradient(circle at 50% 40%, #d7e2ff 0%, transparent 65%)' }}
        />
      </div>

      <div className="relative w-full max-w-[360px]">

        {/* Glass card */}
        <div className="glass rounded-3xl px-8 pt-10 pb-8">

          {/* Header — display-md tight tracking */}
          <div className="mb-8">
            <h1 className="text-[2.5rem] font-bold tracking-[-0.02em] leading-none text-brand-on-surface">
              Mini<br />Jira
            </h1>
            <p className="mt-3 text-sm text-brand-on-surface-variant leading-relaxed">
              Tu espacio de trabajo.<br />Inicia sesión para continuar.
            </p>
            {IS_MOCK && (
              <span className="inline-flex items-center mt-3 gap-1.5 text-[10px] font-bold uppercase tracking-[0.07em] bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                Modo demo activo
              </span>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-[0.07em] text-brand-on-surface-variant">
                Email
              </label>
              <input
                {...register('email')}
                type="email"
                placeholder="tu@empresa.com"
                autoComplete="email"
                className="w-full bg-brand-surface-container-lowest rounded-xl px-4 py-2.5 text-sm text-brand-on-surface placeholder-brand-outline shadow-ghost-border focus:outline-none focus:shadow-[0_0_0_2px_rgba(0,91,191,0.20)] transition-shadow"
              />
              {errors.email && (
                <p className="text-[11px] text-brand-error">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-[0.07em] text-brand-on-surface-variant">
                Contraseña
              </label>
              <input
                {...register('password')}
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full bg-brand-surface-container-lowest rounded-xl px-4 py-2.5 text-sm text-brand-on-surface placeholder-brand-outline shadow-ghost-border focus:outline-none focus:shadow-[0_0_0_2px_rgba(0,91,191,0.20)] transition-shadow"
              />
              {errors.password && (
                <p className="text-[11px] text-brand-error">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-1 bg-primary-gradient text-white rounded-xl px-4 py-3 text-sm font-semibold shadow-elevation-2 hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Iniciando sesión…' : 'Iniciar sesión →'}
            </button>
          </form>

          {/* Demo mode */}
          {IS_MOCK && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-brand-outline-variant/30" />
                <span className="text-[11px] text-brand-on-surface-variant">o continúa con</span>
                <div className="flex-1 h-px bg-brand-outline-variant/30" />
              </div>
              <button
                onClick={handleDemoLogin}
                disabled={demoLoading}
                className="w-full text-sm font-semibold text-brand-primary hover:bg-brand-primary-container/60 rounded-xl px-4 py-2.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {demoLoading ? 'Cargando…' : '🚀  Acceso demo instantáneo'}
              </button>
              <p className="mt-3 text-center text-[10px] text-brand-outline">
                ana@demo.com · demo1234
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
