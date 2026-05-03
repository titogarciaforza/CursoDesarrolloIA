import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button, Card, TextInput, Title, Text, Divider, Badge } from '@tremor/react';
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
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Card className="w-full max-w-sm shadow-sm">
        <div className="mb-6 text-center">
          <Title className="text-2xl font-bold tracking-tight">Mini Jira</Title>
          <Text className="mt-1 text-gray-500">Inicia sesión para continuar</Text>
          {IS_MOCK && (
            <Badge color="amber" className="mt-2">Modo Demo — sin backend</Badge>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <TextInput
              {...register('email')}
              placeholder="tu@empresa.com"
              type="email"
              error={!!errors.email}
              errorMessage={errors.email?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <TextInput
              {...register('password')}
              placeholder="••••••••"
              type="password"
              error={!!errors.password}
              errorMessage={errors.password?.message}
            />
          </div>

          <Button
            type="submit"
            className="w-full mt-2"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            Iniciar sesión
          </Button>
        </form>

        {IS_MOCK && (
          <>
            <Divider>o</Divider>
            <Button
              variant="secondary"
              className="w-full"
              loading={demoLoading}
              disabled={demoLoading}
              onClick={handleDemoLogin}
            >
              🚀 Entrar en modo demo
            </Button>
            <Text className="mt-2 text-center text-xs text-gray-400">
              Admin demo: ana@demo.com / demo1234
            </Text>
          </>
        )}
      </Card>
    </div>
  );
}
