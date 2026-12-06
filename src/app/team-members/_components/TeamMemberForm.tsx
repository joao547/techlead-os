"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { TeamMemberActionState } from "@/app/team-members/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Props = {
  action: (state: TeamMemberActionState, formData: FormData) => Promise<TeamMemberActionState>;
  submitLabel: string;
  defaultValues?: { name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };
};

const initialState: TeamMemberActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function TeamMemberForm({ action, submitLabel, defaultValues }: Props) {
  const [state, formAction] = useFormState(action, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" name="name" defaultValue={defaultValues?.name ?? ""} required maxLength={120} placeholder="Nome da pessoa" />
          {state.fieldErrors?.name ? <p className="text-sm text-red-600">{state.fieldErrors.name}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="roleTitle">Função</Label>
          <Input id="roleTitle" name="roleTitle" defaultValue={defaultValues?.roleTitle ?? ""} required maxLength={120} placeholder="Ex.: Desenvolvedor, QA, Designer" />
          {state.fieldErrors?.roleTitle ? <p className="text-sm text-red-600">{state.fieldErrors.roleTitle}</p> : null}
        </div>
      </div>

      <div className="max-w-xs space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select id="status" name="status" defaultValue={defaultValues?.status ?? "ACTIVE"}>
          <option value="ACTIVE">Ativo</option>
          <option value="INACTIVE">Inativo</option>
        </Select>
        {state.fieldErrors?.status ? <p className="text-sm text-red-600">{state.fieldErrors.status}</p> : null}
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
      ) : null}

      <div className="flex items-center gap-3">
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
