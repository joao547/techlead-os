"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { ActivityActionState } from "@/app/activities/actions";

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
  return <button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</button>;
}

export function ActivityForm({ action, submitLabel, teamMembers, defaultValues }: Props) {
  const [state, formAction] = useFormState(action, initialState);

  return (
    <form action={formAction} className="stack">
      <label>
        Título
        <input name="title" defaultValue={defaultValues?.title ?? ""} required maxLength={160} />
      </label>
      {state.fieldErrors?.title ? <p className="error">{state.fieldErrors.title}</p> : null}

      <label>
        Responsável
        <select name="assigneeMemberId" defaultValue={defaultValues?.assigneeMemberId ?? ""} required>
          <option value="">Selecione...</option>
          {teamMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}
            </option>
          ))}
        </select>
      </label>
      {state.fieldErrors?.assigneeMemberId ? <p className="error">{state.fieldErrors.assigneeMemberId}</p> : null}

      <div className="row">
        <label style={{ flex: 1, minWidth: 220 }}>
          Data de início
          <input type="date" name="startDate" defaultValue={defaultValues?.startDate ?? ""} required />
        </label>
        <label style={{ flex: 1, minWidth: 220 }}>
          Data de fim
          <input type="date" name="endDate" defaultValue={defaultValues?.endDate ?? ""} required />
        </label>
      </div>
      {state.fieldErrors?.startDate ? <p className="error">{state.fieldErrors.startDate}</p> : null}
      {state.fieldErrors?.endDate ? <p className="error">{state.fieldErrors.endDate}</p> : null}

      <label>
        Status
        <select name="status" defaultValue={defaultValues?.status ?? "PLANNED"} required>
          <option value="PLANNED">Planejada</option>
          <option value="IN_PROGRESS">Em andamento</option>
          <option value="BLOCKED">Bloqueada</option>
          <option value="DONE">Concluída</option>
        </select>
      </label>
      {state.fieldErrors?.status ? <p className="error">{state.fieldErrors.status}</p> : null}

      <label>
        Observações (opcional)
        <textarea name="description" defaultValue={defaultValues?.description ?? ""} maxLength={2000} rows={4} />
      </label>
      {state.fieldErrors?.description ? <p className="error">{state.fieldErrors.description}</p> : null}

      {!state.ok && state.message ? <p className="error">{state.message}</p> : null}

      <div className="row">
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
