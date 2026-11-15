import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '@bk/ui';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';

/** Secciones del menú que aún no están construidas. */
export function ComingSoonPage({ title, description, icon }: { title: string; description: string; icon: ReactNode }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={icon}
        title="Estamos construyendo esta sección"
        text="Pronto podrás gestionarla desde aquí. Mientras tanto, revisa los productos."
        action={
          <Link to="/productos" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Ir a productos
          </Link>
        }
      />
    </>
  );
}
