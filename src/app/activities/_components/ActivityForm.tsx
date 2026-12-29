"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { ActivityActionState } from "@/app/activities/actions";
import { withTeamContext } from "@/lib/team-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type TeamMemberOption = { id: string; name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };

type Props = {
  action: (state: ActivityActionState, formData: FormData) => Promise<ActivityActionState>;
  submitLabel: string;
  teamMembers: TeamMemberOption[];
  teamId?: string | null;
  defaultValues?: {
    title: string;
    description: string;
    assigneeMemberId: string;
    startDate: string;
    endDate: string;
    status: "PLANNED" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  };
};

const initialState: ActivityActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

function formatDateBrFromIso(isoDate: string) {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function ActivityForm({ action, submitLabel, teamMembers, teamId, defaultValues }: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = state.submittedValues ?? defaultValues;
  const hasWarnings = (state.warnings?.length ?? 0) > 0;

  const cancelHref = withTeamContext("/activities", teamId);
  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="teamId" value={teamId ?? ""} />
      {hasWarnings ? (
        <Alert variant="warning" className="gap-3 border-warning/40 bg-warning-container px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-warning/40 text-[11px] font-bold text-on-warning-container">!</span>
            <div className="space-y-1">
              <AlertTitle className="text-[14px] font-semibold leading-5 text-on-warning-container">Conflito de agenda identificado</AlertTitle>
              <AlertDescription className="text-[14px] leading-5 text-on-warning-container/90">
                Existem alertas de indisponibilidade para este período. Você pode ajustar os dados ou confirmar o salvamento mesmo assim.
              </AlertDescription>
            </div>
          </div>
          <ul className="space-y-2 pl-8 text-[14px] leading-5 text-on-warning-container">
            {state.warnings?.map((warning) => (
              <li key={`${warning.unavailabilityId}-${warning.type}`} className="list-disc">
                <span className="font-semibold">
                  {warning.type === "DIRECT_CONFLICT" ? "Conflito direto" : "Risco próximo"}:
                </span>{" "}
                {warning.assigneeName} — {warning.message}{" "}
                <span className="font-mono text-[12px] text-on-warning-container/90">
                  ({warning.unavailabilityType === "VACATION" ? "Férias" : "Folga"}: {formatDateBrFromIso(warning.unavailabilityStartDate)} a {formatDateBrFromIso(warning.unavailabilityEndDate)})
                </span>
              </li>
            ))}
          </ul>
          <label className="ml-8 flex items-start gap-3 rounded-md border border-warning/30 bg-surface-container-lowest/70 px-3 py-2.5 text-[14px] text-on-warning-container">
            <input type="checkbox" name="confirmWarnings" value="true" className="mt-0.5 h-4 w-4 rounded border-warning/50 accent-primary" />
            <span>Confirmo que quero salvar mesmo com os alertas acima.</span>
          </label>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
            <div className="mb-5">
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Escopo da atividade</h2>
              <p className="mt-1 text-[13px] leading-5 text-on-surface-variant">Defina o título e o contexto para o time.</p>
            </div>
            <div className="space-y-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="title">Título</Label>
                <Input id="title" name="title" defaultValue={values?.title ?? ""} required maxLength={160} placeholder="Ex.: Revisar PR da feature X" />
                {state.fieldErrors?.title ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.title}</p> : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="description">Observações</Label>
                <Textarea id="description" name="description" defaultValue={values?.description ?? ""} maxLength={2000} rows={6} placeholder="Contexto, links, critérios ou observações da atividade..." />
                <p className="text-[12px] leading-4 text-on-surface-variant">Opcional. Use para registrar critérios, links ou contexto.</p>
                {state.fieldErrors?.description ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.description}</p> : null}
              </div>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
            <div className="mb-5">
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.1px] text-on-surface">Planejamento</h2>
              <p className="mt-1 text-[13px] leading-5 text-on-surface-variant">Responsável, período e status.</p>
            </div>

            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="assigneeMemberId">Responsável</Label>
                <Select id="assigneeMemberId" name="assigneeMemberId" defaultValue={values?.assigneeMemberId ?? ""} required>
                  <option value="">Selecione...</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}
                    </option>
                  ))}
                </Select>
                {state.fieldErrors?.assigneeMemberId ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.assigneeMemberId}</p> : null}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-5">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="startDate">Início</Label>
                  <Input id="startDate" type="date" name="startDate" defaultValue={values?.startDate ?? ""} required className="font-mono text-[13px]" />
                  {state.fieldErrors?.startDate ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.startDate}</p> : null}
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="endDate">Fim</Label>
                  <Input id="endDate" type="date" name="endDate" defaultValue={values?.endDate ?? ""} required className="font-mono text-[13px]" />
                  {state.fieldErrors?.endDate ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.endDate}</p> : null}
                </div>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-outline-variant pt-5">
                <Label htmlFor="status">Coluna no quadro</Label>
                <Select id="status" name="status" defaultValue={values?.status ?? "PLANNED"} required>
                  <option value="PLANNED">A fazer</option>
                  <option value="IN_PROGRESS">Em progresso</option>
                  <option value="BLOCKED">Bloqueado</option>
                  <option value="DONE">Concluído</option>
                </Select>
                {state.fieldErrors?.status ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.status}</p> : null}
              </div>
            </div>
          </section>

          <div className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3 text-[13px] leading-5 text-on-surface-variant">
            O sistema exibe alertas de conflito de indisponibilidade, mas não bloqueia o salvamento.
          </div>
        </aside>
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
      ) : null}

      <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-5">
        <Button asChild variant="outline" type="button">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
        <SubmitButton label={hasWarnings ? "Salvar mesmo assim" : submitLabel} />
      </div>
    </form>
  );
}

