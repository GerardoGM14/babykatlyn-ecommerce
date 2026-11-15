import { Link } from 'react-router-dom';
import { SearchIcon, buttonClasses } from '@bk/ui';
import { EmptyState } from '@/shared/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<SearchIcon size={26} />}
      title="Esta sección no existe"
      text="Puede que el enlace esté mal escrito o que la sección se haya movido."
      action={
        <Link to="/" className={buttonClasses({ size: 'sm' })}>
          Volver al resumen
        </Link>
      }
    />
  );
}
