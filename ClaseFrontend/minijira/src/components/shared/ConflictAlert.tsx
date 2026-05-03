import { Callout } from '@tremor/react';

interface ConflictAlertProps {
  onReload: () => void;
}

export function ConflictAlert({ onReload }: ConflictAlertProps) {
  return (
    <Callout
      className="mb-4"
      title="Conflicto de edición"
      color="rose"
    >
      Este ticket fue modificado por otro usuario.{' '}
      <button
        onClick={onReload}
        className="underline font-medium hover:text-rose-800"
      >
        Recargar ticket
      </button>{' '}
      para ver los cambios recientes.
    </Callout>
  );
}
