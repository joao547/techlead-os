"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { ActivityActionState } from "@/app/activities/actions";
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

export function ActivityForm({ action, submitLabel, teamMembers, defaultValues }: Props) {
  const [state, formAction] = useFormState(action, initialState);
  const values = state.submittedValues ?? defaultValues;
  const hasWarnings = (state.warnings?.length ?? 0) > 0;

  return (
    <form action={formAction} className="space-y-5">
      {hasWarnings ? (
        <Alert variant="warning" className="space-y-3">
          <div>
            <AlertTitle>Alertas de indisponibilidade (não bloqueantes)</AlertTitle>
            <AlertDescription>
              Você pode ajustar os dados ou confirmar o salvamento mesmo assim.
            </AlertDescription>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm text-amber-950">
            {state.warnings?.map((warning) => (
              <li key={`${warning.unavailabilityId}-${warning.type}`}>
                <span className="font-medium">
                  {warning.type === "DIRECT_CONFLICT" ? "Conflito direto" : "Risco próximo"}:
                </span>{" "}
                {warning.assigneeName} — {warning.message}{" "}
                <span className="text-amber-800">
                  ({warning.unavailabilityType === "VACATION" ? "Férias" : "Folga"}: {formatDateBrFromIso(warning.unavailabilityStartDate)} a {formatDateBrFromIso(warning.unavailabilityEndDate)})
                </span>
              </li>
            ))}
          </ul>
          <label className="flex items-start gap-3 rounded-lg border border-amber-200 bg-white/70 p-3 text-sm text-amber-950">
            <input type="checkbox" name="confirmWarnings" value="true" className="mt-0.5 h-4 w-4 rounded border-amber-300" />
            <span>Confirmo que quero salvar mesmo com os alertas acima.</span>
          </label>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="title">Título</Label>
        <Input id="title" name="title" defaultValue={values?.title ?? ""} required maxLength={160} placeholder="Ex.: Revisar PR da feature X" />
        {state.fieldErrors?.title ? <p className="text-sm text-red-600">{state.fieldErrors.title}</p> : null}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="assigneeMemberId">Responsável</Label>
          <Select id="assigneeMemberId" name="assigneeMemberId" defaultValue={values?.assigneeMemberId ?? ""} required>
            <option value="">Selecione...</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}
              </option>
            ))}
          </Select>
          {state.fieldErrors?.assigneeMemberId ? <p className="text-sm text-red-600">{state.fieldErrors.assigneeMemberId}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={values?.status ?? "PLANNED"} required>
            <option value="PLANNED">Planejada</option>
            <option value="IN_PROGRESS">Em andamento</option>
            <option value="BLOCKED">Bloqueada</option>
            <option value="DONE">Concluída</option>
          </Select>
          {state.fieldErrors?.status ? <p className="text-sm text-red-600">{state.fieldErrors.status}</p> : null}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startDate">Data de início</Label>
          <Input id="startDate" type="date" name="startDate" defaultValue={values?.startDate ?? ""} required />
          {state.fieldErrors?.startDate ? <p className="text-sm text-red-600">{state.fieldErrors.startDate}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="endDate">Data de fim</Label>
          <Input id="endDate" type="date" name="endDate" defaultValue={values?.endDate ?? ""} required />
          {state.fieldErrors?.endDate ? <p className="text-sm text-red-600">{state.fieldErrors.endDate}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Observações (opcional)</Label>
        <Textarea id="description" name="description" defaultValue={values?.description ?? ""} maxLength={2000} rows={4} placeholder="Contexto, links, critérios ou observações da atividade..." />
        {state.fieldErrors?.description ? <p className="text-sm text-red-600">{state.fieldErrors.description}</p> : null}
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
      ) : null}

      <div className="flex items-center gap-3">
        <SubmitButton label={hasWarnings ? "Salvar mesmo assim" : submitLabel} />
      </div>
    </form>
  );
}
