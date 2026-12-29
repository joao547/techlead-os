"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { TeamMemberActionState } from "@/app/team-members/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { withTeamContext } from "@/lib/team-context";

type TeamOption = { id: string; name: string; status: "ACTIVE" | "INACTIVE" };

type Props = {
  action: (state: TeamMemberActionState, formData: FormData) => Promise<TeamMemberActionState>;
  submitLabel: string;
  teams: TeamOption[];
  teamId?: string | null;
  defaultValues?: { name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE"; hourBalance: string; teamId: string | null };
};

const initialState: TeamMemberActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function TeamMemberForm({ action, submitLabel, teams, teamId, defaultValues }: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const cancelHref = withTeamContext("/team-members", teamId);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="teamContextId" value={teamId ?? ""} />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" name="name" defaultValue={defaultValues?.name ?? ""} required maxLength={120} placeholder="Ex.: Maria Silva" />
          {state.fieldErrors?.name ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.name}</p> : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="roleTitle">Função</Label>
          <Input id="roleTitle" name="roleTitle" defaultValue={defaultValues?.roleTitle ?? ""} required maxLength={120} placeholder="Ex.: Desenvolvedor(a) Backend" />
          {state.fieldErrors?.roleTitle ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.roleTitle}</p> : null}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="teamIdSelect">Time</Label>
          <Select id="teamIdSelect" name="teamId" defaultValue={defaultValues?.teamId ?? ""}>
            <option value="">Sem time</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}{team.status === "INACTIVE" ? " (Inativo)" : ""}
              </option>
            ))}
          </Select>
          <p className="text-[12px] leading-4 text-on-surface-variant">Opcional. Um membro pode pertencer a no máximo 1 time.</p>
          {state.fieldErrors?.teamId ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.teamId}</p> : null}
        </div>

        <div className="max-w-xs flex flex-col gap-1.5">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={defaultValues?.status ?? "ACTIVE"}>
            <option value="ACTIVE">Ativo</option>
            <option value="INACTIVE">Inativo</option>
          </Select>
          {state.fieldErrors?.status ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.status}</p> : null}
        </div>

        <div className="max-w-xs flex flex-col gap-1.5">
          <Label htmlFor="hourBalance">Saldo de horas</Label>
          <Input
            id="hourBalance"
            name="hourBalance"
            type="number"
            step="0.01"
            min={-9999.99}
            max={9999.99}
            defaultValue={defaultValues?.hourBalance ?? "0"}
            placeholder="Ex.: 8 ou -2.5"
          />
          <p className="text-[12px] leading-4 text-on-surface-variant">Use valores negativos para saldo devedor. Ex.: -2.5 = -2h30m.</p>
          {state.fieldErrors?.hourBalance ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.hourBalance}</p> : null}
        </div>
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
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
