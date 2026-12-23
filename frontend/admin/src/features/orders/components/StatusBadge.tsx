import { cn } from '@bk/ui';
import { STATUS_LABELS, STATUS_STYLES } from '../model/status';
import type { OrderStatus } from '../model/types';

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', STATUS_STYLES[status], className)}>
      {STATUS_LABELS[status]}
    </span>
  );
}
