import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button, Card, TextInput, Select, SelectItem, MultiSelect, MultiSelectItem, NumberInput } from '@tremor/react';
import { Ticket } from '../../types/ticket.types';
import { User } from '../../types/user.types';
import { ticketSchema, TicketFormValues } from '../../schemas/ticket.schema';
import { useTicketsStore } from '../../store/tickets.store';
import { usersApi } from '../../api/users.api';
import { MarkdownEditor } from '../shared/MarkdownEditor';
import { CharCounter } from '../shared/CharCounter';

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
const TAGS = ['Bug', 'Feature', 'Improvement', 'Documentation'] as const;

interface TicketEditFormProps {
  ticket: Ticket;
  onSaved: (updated: Ticket) => void;
  onConflict: () => void;
}

export function TicketEditForm({ ticket, onSaved, onConflict }: TicketEditFormProps) {
  const updateTicket = useTicketsStore((s) => s.updateTicket);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => { usersApi.list(true).then(setUsers).catch(() => {}); }, []);

  const { register, handleSubmit, control, watch, formState: { errors, isSubmitting } } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      title:          ticket.title,
      description:    ticket.description ?? '',
      priority:       ticket.priority,
      tags:           ticket.tags,
      assignedTo:     ticket.assignedTo,
      estimatedHours: ticket.estimatedHours,
      actualHours:    ticket.actualHours,
    },
  });

  const titleValue = watch('title', '');
  const descValue  = watch('description', '');

  const onSubmit = async (data: TicketFormValues) => {
    try {
      const updated = await updateTicket(ticket.id, { ...data, version: ticket.version });
      toast.success('Ticket actualizado');
      onSaved(updated);
    } catch (err: any) {
      if (err?.response?.status === 409) {
        onConflict();
      } else {
        toast.error('Error al actualizar');
      }
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
          <TextInput {...register('title')} maxLength={120} error={!!errors.title} errorMessage={errors.title?.message} />
          <div className="flex justify-end mt-1"><CharCounter current={titleValue.length} max={120} /></div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descripción *</label>
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <MarkdownEditor value={field.value ?? ''} onChange={field.onChange} error={errors.description?.message} />
            )}
          />
          <div className="flex justify-end mt-1"><CharCounter current={descValue?.length ?? 0} max={5000} /></div>
        </div>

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
          </div>
        </div>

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

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Horas estimadas</label>
            <Controller name="estimatedHours" control={control}
              render={({ field }) => <NumberInput value={field.value ?? undefined} onValueChange={(v) => field.onChange(v ?? null)} placeholder="0" min={0} step={0.5} />} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Horas reales</label>
            <Controller name="actualHours" control={control}
              render={({ field }) => <NumberInput value={field.value ?? undefined} onValueChange={(v) => field.onChange(v ?? null)} placeholder="0" min={0} step={0.5} />} />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="submit" size="sm" loading={isSubmitting} disabled={isSubmitting}>Guardar</Button>
        </div>
      </form>
    </Card>
  );
}
