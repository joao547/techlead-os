"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatActivityStatus, formatDateBr, type ActivityStatusValue } from "@/lib/activities";
import { updateActivityStatusAction } from "@/app/activities/actions";

export type BoardActivity = {
  id: string;
  title: string;
  description: string | null;
  status: ActivityStatusValue;
  startDate: string; // ISO
  endDate: string;   // ISO
  assigneeName: string;
};

const COLUMNS: Array<{ status: ActivityStatusValue; title: string }> = [
  { status: "PLANNED", title: "A fazer" },
  { status: "IN_PROGRESS", title: "Em progresso" },
  { status: "BLOCKED", title: "Em revisão" },
  { status: "DONE", title: "Concluído" },
];

function statusBadgeVariant(status: ActivityStatusValue) {
  switch (status) {
    case "DONE": return "success" as const;
    case "IN_PROGRESS": return "default" as const;
    case "BLOCKED": return "warning" as const;
    default: return "secondary" as const;
  }
}

export function ActivitiesBoard({ activities, canManage }: { activities: BoardActivity[]; canManage: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState(activities);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<ActivityStatusValue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const grouped = useMemo(() => {
    const map: Record<ActivityStatusValue, BoardActivity[]> = { PLANNED: [], IN_PROGRESS: [], BLOCKED: [], DONE: [] };
    for (const item of items) map[item.status].push(item);
    return map;
  }, [items]);

  function onDrop(status: ActivityStatusValue) {
    if (!canManage || !draggingId) return;
    const current = items.find((i) => i.id === draggingId);
    setOverColumn(null);
    setDraggingId(null);
    if (!current || current.status === status) return;

    const previous = items;
    setItems((prev) => prev.map((i) => (i.id === draggingId ? { ...i, status } : i)));
    setError(null);

    startTransition(async () => {
      const result = await updateActivityStatusAction({ activityId: draggingId, status });
      if (!result.ok) {
        setItems(previous);
        setError(result.message ?? "Falha ao mover atividade.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {error ? (
        <div className="rounded-md border border-error/30 bg-error-container px-4 py-3 text-[13px] text-on-error-container">{error}</div>
      ) : null}
      {canManage ? (
        <p className="text-[12px] text-on-surface-variant">Dica: arraste um card para mudar de coluna, ou clique no card para abrir os detalhes/edição.</p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const columnItems = grouped[column.status];
          const isOver = overColumn === column.status;
          return (
            <section
              key={column.status}
              className={`rounded-lg border p-3 md:p-4 transition-colors ${isOver ? "border-primary bg-surface-container" : "border-outline-variant bg-surface-container-low"}`}
              onDragOver={(e) => { if (!canManage) return; e.preventDefault(); setOverColumn(column.status); }}
              onDragLeave={() => setOverColumn((curr) => (curr === column.status ? null : curr))}
              onDrop={(e) => { e.preventDefault(); onDrop(column.status); }}
            >
              <header className="mb-4 flex items-center justify-between gap-3 px-1">
                <h2 className="font-display text-[16px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">{column.title}</h2>
                <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] font-semibold text-on-surface-variant tabular-nums">
                  {columnItems.length}
                </span>
              </header>

              <div className="flex min-h-[120px] flex-col gap-3">
                {columnItems.length === 0 ? (
                  <div className={`rounded-md border border-dashed px-4 py-6 text-center text-[13px] text-on-surface-variant ${isOver ? "border-primary bg-surface-container-lowest" : "border-outline-variant bg-surface-container-lowest/60"}`}>
                    {canManage ? "Solte uma atividade aqui." : "Nenhuma atividade."}
                  </div>
                ) : (
                  columnItems.map((activity) => (
                    <article
                      key={activity.id}
                      draggable={canManage && !isPending}
                      onDragStart={() => { setDraggingId(activity.id); setError(null); }}
                      onDragEnd={() => { setDraggingId(null); setOverColumn(null); }}
                      className={`rounded-md border border-outline-variant bg-surface-container-lowest p-4 shadow-none ${draggingId === activity.id ? "opacity-60" : ""} ${canManage ? "cursor-grab active:cursor-grabbing" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <Link href={`/activities/${activity.id}`} className="min-w-0 flex-1 group">
                          <p className="text-[14px] font-semibold leading-5 text-on-surface group-hover:text-primary transition-colors">{activity.title}</p>
                          {activity.description ? (
                            <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-on-surface-variant">{activity.description}</p>
                          ) : null}
                        </Link>
                        {canManage ? (
                          <Link href={`/activities/${activity.id}/edit`} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface" aria-label={`Editar ${activity.title}`}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant={statusBadgeVariant(activity.status)}>{formatActivityStatus(activity.status)}</Badge>
                        <span className="text-[12px] text-on-surface-variant">{activity.assigneeName}</span>
                      </div>

                      <Link href={`/activities/${activity.id}`} className="mt-3 flex items-center gap-2 border-t border-outline-variant pt-3 text-[12px] text-on-surface-variant hover:text-on-surface">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span className="font-mono text-[11px]">{formatDateBr(new Date(activity.startDate))} - {formatDateBr(new Date(activity.endDate))}</span>
                      </Link>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
