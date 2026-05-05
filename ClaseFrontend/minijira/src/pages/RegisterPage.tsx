import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button, Card, TextInput, Title, Text } from '@tremor/react';
import axiosInstance from '../api/axiosInstance';

const schema = z.object({
  name:     z.string().min(1, 'El nombre es obligatorio'),
  email:    z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const navigate = useNavigate();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await axiosInstance.post('/auth/register', data);
      toast.success('Cuenta creada. Inicia sesión.');
      navigate('/login');
    } catch (err: any) {
      const msg: string = err?.response?.data?.error?.message ?? 'Error al registrar';
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-background p-4">
      <Card className="w-full max-w-sm space-y-5">
        <Title>Crear cuenta</Title>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <TextInput
              {...register('name')}
              placeholder="Tu nombre"
              error={!!errors.name}
              errorMessage={errors.name?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <TextInput
              {...register('email')}
              type="email"
              placeholder="correo@ejemplo.com"
              error={!!errors.email}
              errorMessage={errors.email?.message}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña *</label>
            <TextInput
              {...register('password')}
              type="password"
              placeholder="Mínimo 8 caracteres"
              error={!!errors.password}
              errorMessage={errors.password?.message}
            />
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting} disabled={isSubmitting}>
            Registrarse
          </Button>
        </form>

        <Text className="text-center text-sm">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-brand-primary hover:underline font-medium">
            Inicia sesión
          </Link>
        </Text>
      </Card>
    </div>
  );
}
