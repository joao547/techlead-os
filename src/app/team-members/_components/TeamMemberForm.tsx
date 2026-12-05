"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { TeamMemberActionState } from "@/app/team-members/actions";

type Props = {
  action: (state: TeamMemberActionState, formData: FormData) => Promise<TeamMemberActionState>;
  submitLabel: string;
  defaultValues?: {
    name: string;
    roleTitle: string;
    status: "ACTIVE" | "INACTIVE";
  };
};

const initialState: TeamMemberActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? "Salvando..." : label}
    </button>
  );
}

export function TeamMemberForm({ action, submitLabel, defaultValues }: Props) {
  const [state, formAction] = useFormState(action, initialState);

  return (
    <form action={formAction} className="stack">
      <label>
        Nome
        <input name="name" defaultValue={defaultValues?.name ?? ""} required maxLength={120} />
      </label>
      {state.fieldErrors?.name ? <p className="error">{state.fieldErrors.name}</p> : null}

      <label>
        Função
        <input
          name="roleTitle"
          defaultValue={defaultValues?.roleTitle ?? ""}
          required
          maxLength={120}
          placeholder="Ex.: Desenvolvedor, QA, Designer"
        />
      </label>
      {state.fieldErrors?.roleTitle ? <p className="error">{state.fieldErrors.roleTitle}</p> : null}

      <label>
        Status
        <select name="status" defaultValue={defaultValues?.status ?? "ACTIVE"}>
          <option value="ACTIVE">Ativo</option>
          <option value="INACTIVE">Inativo</option>
        </select>
      </label>
      {state.fieldErrors?.status ? <p className="error">{state.fieldErrors.status}</p> : null}

      {!state.ok && state.message ? <p className="error">{state.message}</p> : null}

      <div className="row">
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
