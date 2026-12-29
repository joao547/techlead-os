"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { UnavailabilityActionState } from "@/app/unavailabilities/actions";
import { withTeamContext } from "@/lib/team-context";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type TeamMemberOption = { id: string; name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };

type Props = {
  action: (state: UnavailabilityActionState, formData: FormData) => Promise<UnavailabilityActionState>;
  submitLabel: string;
  teamMembers: TeamMemberOption[];
  teamId?: string | null;
  mode?: "create" | "edit";
  defaultValues?: {
    teamMemberId: string;
    type: "DAY_OFF" | "VACATION";
    startDate: string;
    endDate: string;
    note: string;
    hoursDeducted: string;
  };
};

const initialState: UnavailabilityActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function UnavailabilityForm({ action, submitLabel, teamMembers, teamId, defaultValues, mode = "create" }: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const isEdit = mode === "edit";

  const cancelHref = withTeamContext("/unavailabilities", teamId);
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="teamId" value={teamId ?? ""} />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="teamMemberId">Pessoa</Label>
          <Select id="teamMemberId" name="teamMemberId" defaultValue={defaultValues?.teamMemberId ?? ""} required>
            <option value="">Selecione...</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}
              </option>
            ))}
          </Select>
          {state.fieldErrors?.teamMemberId ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.teamMemberId}</p> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="type">Tipo</Label>
          <Select id="type" name="type" defaultValue={defaultValues?.type ?? "VACATION"} required>
            <option value="VACATION">Férias</option>
            <option value="DAY_OFF">Folga</option>
          </Select>
          {state.fieldErrors?.type ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.type}</p> : null}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="startDate">Data de início</Label>
          <Input id="startDate" type="date" name="startDate" defaultValue={defaultValues?.startDate ?? ""} required className="font-mono text-[13px]" />
          {state.fieldErrors?.startDate ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.startDate}</p> : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="endDate">Data de fim</Label>
          <Input id="endDate" type="date" name="endDate" defaultValue={defaultValues?.endDate ?? ""} required className="font-mono text-[13px]" />
          {state.fieldErrors?.endDate ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.endDate}</p> : null}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="hoursDeducted">Horas a descontar do banco (opcional)</Label>
          <Input
            id="hoursDeducted"
            type="number"
            name="hoursDeducted"
            step="0.25"
            min="0.25"
            inputMode="decimal"
            defaultValue={defaultValues?.hoursDeducted ?? ""}
            placeholder="Ex.: 8"
          />
          <p className="text-[12px] leading-4 text-on-surface-variant">
            {isEdit
              ? "Ao salvar, o saldo será ajustado automaticamente pela diferença (inclusive ao limpar ou trocar a pessoa). Deixe em branco para não descontar."
              : "Ao salvar, esse valor será descontado do saldo de horas do membro. Deixe em branco para não descontar."}
          </p>
          {state.fieldErrors?.hoursDeducted ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.hoursDeducted}</p> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="note">Observação (opcional)</Label>
          <Textarea id="note" name="note" defaultValue={defaultValues?.note ?? ""} maxLength={500} rows={3} placeholder="Ex.: Férias programadas, folga médica..." />
          {state.fieldErrors?.note ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.note}</p> : null}
        </div>
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
      ) : null}

      <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-5">
        <Button asChild variant="outline" type="button">
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
