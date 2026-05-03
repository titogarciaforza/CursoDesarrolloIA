import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, Card, Table, TableHead, TableHeaderCell, TableBody, TableRow, TableCell, Title, Badge } from '@tremor/react';
import { usersApi } from '../api/users.api';
import { User } from '../types/user.types';

export default function AdminUsersPage() {
  const [users, setUsers]     = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    usersApi.list()
      .then(setUsers)
      .catch(() => toast.error('Error al cargar usuarios'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleToggle = async (user: User) => {
    try {
      if (user.active) {
        await usersApi.deactivate(user.id);
        toast.success(`${user.name} desactivado`);
      } else {
        await usersApi.activate(user.id);
        toast.success(`${user.name} activado`);
      }
      load();
    } catch { toast.error('Error al cambiar estado del usuario'); }
  };

  const handleReset = async (user: User) => {
    if (!window.confirm(`¿Resetear contraseña de ${user.name}?`)) return;
    try {
      await usersApi.resetPassword(user.id);
      toast.success(`Se envió email de reset a ${user.email}`);
    } catch { toast.error('Error al resetear contraseña'); }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <Title className="mb-6">Gestión de Usuarios</Title>

      <Card>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          </div>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Nombre</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Rol</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Acciones</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell className="text-gray-500">{user.email}</TableCell>
                  <TableCell>
                    <Badge color={user.role === 'admin' ? 'purple' : 'slate'}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge color={user.active ? 'emerald' : 'rose'}>
                      {user.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="xs" variant="secondary" onClick={() => handleToggle(user)}>
                        {user.active ? 'Desactivar' : 'Activar'}
                      </Button>
                      <Button size="xs" variant="secondary" onClick={() => handleReset(user)}>
                        Reset pwd
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
