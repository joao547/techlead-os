"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { TeamActionState } from "@/app/admin/teams/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { withTeamContext } from "@/lib/team-context";

type Props = {
  action: (state: TeamActionState, formData: FormData) => Promise<TeamActionState>;
  submitLabel: string;
  teamId?: string | null;
  defaultValues?: { name: string; status: "ACTIVE" | "INACTIVE" };
};

const initialState: TeamActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function TeamForm({ action, submitLabel, teamId, defaultValues }: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const [name, setName] = useState(defaultValues?.name ?? "");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">(defaultValues?.status ?? "ACTIVE");
  const cancelHref = withTeamContext("/admin/teams", teamId);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="teamId" value={teamId ?? ""} />
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome do time</Label>
          <Input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Ex.: Plataforma" />
          {state.fieldErrors?.name ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.name}</p> : null}
        </div>
        <div className="max-w-xs flex flex-col gap-1.5">
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "INACTIVE")}>
            <option value="ACTIVE">Ativo</option>
            <option value="INACTIVE">Inativo</option>
          </Select>
          {state.fieldErrors?.status ? <p className="text-[13px] leading-5 text-error">{state.fieldErrors.status}</p> : null}
        </div>
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
      ) : null}

      <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-5">
        <Button asChild variant="outline" type="button"><Link href={cancelHref}>Cancelar</Link></Button>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
