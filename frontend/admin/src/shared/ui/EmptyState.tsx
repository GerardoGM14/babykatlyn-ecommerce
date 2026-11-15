import type { ReactNode } from 'react';

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-rosa-corazon bg-white px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-rosa-niebla text-rosa">{icon}</span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-[420px] text-[15px] text-cacao-suave">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
