import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button, Card, TextInput, Select, SelectItem, MultiSelect, MultiSelectItem, NumberInput, Title } from '@tremor/react';
import { useTicketsStore } from '../store/tickets.store';
import { usersApi } from '../api/users.api';
import { useEffect, useState } from 'react';
import { User } from '../types/user.types';
import { ticketSchema, TicketFormValues } from '../schemas/ticket.schema';
import { CharCounter } from '../components/shared/CharCounter';
import { MarkdownEditor } from '../components/shared/MarkdownEditor';

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
const TAGS = ['Bug', 'Feature', 'Improvement', 'Documentation'] as const;

export default function TicketFormPage() {
  const createTicket = useTicketsStore((s) => s.createTicket);
  const navigate     = useNavigate();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    usersApi.list(true).then(setUsers).catch(() => {});
  }, []);

  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { tags: [], assignedTo: null, estimatedHours: null, actualHours: null },
  });

  const titleValue = watch('title', '');
  const descValue  = watch('description', '');

  const onSubmit = async (data: TicketFormValues) => {
    try {
      const ticket = await createTicket({ ...data });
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

          {/* Priority + Tags row */}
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Etiquetas *</label>
              <Controller
                name="tags"
                control={control}
                render={({ field }) => (
                  <MultiSelect value={field.value} onValueChange={field.onChange}>
                    {TAGS.map((t) => <MultiSelectItem key={t} value={t}>{t}</MultiSelectItem>)}
                  </MultiSelect>
                )}
              />
              {errors.tags && <p className="text-xs text-red-500 mt-1">{errors.tags.message}</p>}
            </div>
          </div>

          {/* Assignee */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Asignado a</label>
            <Controller
              name="assignedTo"
              control={control}
              render={({ field }) => (
                <Select value={field.value?.toString() ?? ''} onValueChange={(v) => field.onChange(v ? Number(v) : null)}>
                  <SelectItem value="">Sin asignar</SelectItem>
                  {users.map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
                </Select>
              )}
            />
          </div>

          {/* Hours */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Horas estimadas</label>
              <Controller
                name="estimatedHours"
                control={control}
                render={({ field }) => (
                  <NumberInput
                    value={field.value ?? undefined}
                    onValueChange={(v) => field.onChange(v ?? null)}
                    placeholder="0"
                    min={0}
                    step={0.5}
                  />
                )}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Horas reales</label>
              <Controller
                name="actualHours"
                control={control}
                render={({ field }) => (
                  <NumberInput
                    value={field.value ?? undefined}
                    onValueChange={(v) => field.onChange(v ?? null)}
                    placeholder="0"
                    min={0}
                    step={0.5}
                  />
                )}
              />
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
