import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Button, Card, TextInput, Select, SelectItem, Title } from '@tremor/react';
import { useTicketsStore } from '../store/tickets.store';
import { CharCounter } from '../components/shared/CharCounter';
import { MarkdownEditor } from '../components/shared/MarkdownEditor';

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
const LABELS     = ['Bug', 'Feature', 'Improvement', 'Documentation'] as const;

const formSchema = z.object({
  title:       z.string().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),
  description: z.string().min(1, 'La descripción es obligatoria').max(5000, 'Máximo 5000 caracteres'),
  priority:    z.enum(PRIORITIES),
  label:       z.enum(LABELS),
});

type FormValues = z.infer<typeof formSchema>;

export default function TicketFormPage() {
  const createTicket = useTicketsStore((s) => s.createTicket);
  const navigate     = useNavigate();

  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { priority: 'Medium', label: 'Feature' },
  });

  const titleValue = watch('title', '');
  const descValue  = watch('description', '');

  const onSubmit = async (data: FormValues) => {
    try {
      const ticket = await createTicket({ ...data, tags: [data.label] });
      toast.success('Ticket creado correctamente');
      navigate(`/tickets/${ticket.id}`);
    } catch {
      toast.error('Error al crear el ticket');
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Title className="mb-6">Nuevo Ticket</Title>
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
            <TextInput
              {...register('title')}
              placeholder="Título del ticket"
              maxLength={120}
              error={!!errors.title}
              errorMessage={errors.title?.message}
            />
            <div className="flex justify-end mt-1"><CharCounter current={titleValue.length} max={120} /></div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción *</label>
            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <MarkdownEditor
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  error={errors.description?.message}
                />
              )}
            />
            <div className="flex justify-end mt-1"><CharCounter current={descValue?.length ?? 0} max={5000} /></div>
          </div>

          {/* Priority + Label row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prioridad *</label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </Select>
                )}
              />
              {errors.priority && <p className="text-xs text-red-500 mt-1">{errors.priority.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Etiqueta *</label>
              <Controller
                name="label"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    {LABELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                  </Select>
                )}
              />
              {errors.label && <p className="text-xs text-red-500 mt-1">{errors.label.message}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>Crear Ticket</Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/tickets')}>Cancelar</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
