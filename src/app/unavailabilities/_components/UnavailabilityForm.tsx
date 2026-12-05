"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { UnavailabilityActionState } from "@/app/unavailabilities/actions";

type TeamMemberOption = { id: string; name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };

type Props = {
  action: (state: UnavailabilityActionState, formData: FormData) => Promise<UnavailabilityActionState>;
  submitLabel: string;
  teamMembers: TeamMemberOption[];
  defaultValues?: {
    teamMemberId: string;
    type: "DAY_OFF" | "VACATION";
    startDate: string;
    endDate: string;
    note: string;
  };
};

const initialState: UnavailabilityActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</button>;
}

export function UnavailabilityForm({ action, submitLabel, teamMembers, defaultValues }: Props) {
  const [state, formAction] = useFormState(action, initialState);

  return (
    <form action={formAction} className="stack">
      <label>
        Pessoa
        <select name="teamMemberId" defaultValue={defaultValues?.teamMemberId ?? ""} required>
          <option value="">Selecione...</option>
          {teamMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}
            </option>
          ))}
        </select>
      </label>
      {state.fieldErrors?.teamMemberId ? <p className="error">{state.fieldErrors.teamMemberId}</p> : null}

      <label>
        Tipo
        <select name="type" defaultValue={defaultValues?.type ?? "VACATION"} required>
          <option value="VACATION">Férias</option>
          <option value="DAY_OFF">Folga</option>
        </select>
      </label>
      {state.fieldErrors?.type ? <p className="error">{state.fieldErrors.type}</p> : null}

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
        Observação (opcional)
        <textarea name="note" defaultValue={defaultValues?.note ?? ""} maxLength={500} rows={3} />
      </label>
      {state.fieldErrors?.note ? <p className="error">{state.fieldErrors.note}</p> : null}

      {!state.ok && state.message ? <p className="error">{state.message}</p> : null}

      <div className="row">
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
