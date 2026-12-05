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
    <form action={formAction} className="stack">
      {hasWarnings ? (
        <div className="card stack" style={{ borderColor: "#f59e0b", background: "#fffbeb" }}>
          <div className="stack" style={{ gap: 4 }}>
            <strong>Alertas de indisponibilidade (não bloqueantes)</strong>
            <p className="muted" style={{ margin: 0 }}>
              Você pode ajustar os dados ou confirmar o salvamento mesmo assim.
            </p>
          </div>
          <ul>
            {state.warnings?.map((warning) => (
              <li key={`${warning.unavailabilityId}-${warning.type}`}>
                <strong>{warning.type === "DIRECT_CONFLICT" ? "Conflito direto" : "Risco próximo"}:</strong>{" "}
                {warning.assigneeName} — {warning.message}{" "}
                <span className="muted">
                  ({warning.unavailabilityType === "VACATION" ? "Férias" : "Folga"}:{" "}
                  {formatDateBrFromIso(warning.unavailabilityStartDate)} a {formatDateBrFromIso(warning.unavailabilityEndDate)})
                </span>
              </li>
            ))}
          </ul>
          <label className="row" style={{ alignItems: "flex-start" }}>
            <input type="checkbox" name="confirmWarnings" value="true" style={{ width: 16, height: 16, marginTop: 2 }} />
            <span>Confirmo que quero salvar mesmo com os alertas acima.</span>
          </label>
        </div>
      ) : null}

      <label>
        Título
        <input name="title" defaultValue={values?.title ?? ""} required maxLength={160} />
      </label>
      {state.fieldErrors?.title ? <p className="error">{state.fieldErrors.title}</p> : null}

      <label>
        Responsável
        <select name="assigneeMemberId" defaultValue={values?.assigneeMemberId ?? ""} required>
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
          <input type="date" name="startDate" defaultValue={values?.startDate ?? ""} required />
        </label>
        <label style={{ flex: 1, minWidth: 220 }}>
          Data de fim
          <input type="date" name="endDate" defaultValue={values?.endDate ?? ""} required />
        </label>
      </div>
      {state.fieldErrors?.startDate ? <p className="error">{state.fieldErrors.startDate}</p> : null}
      {state.fieldErrors?.endDate ? <p className="error">{state.fieldErrors.endDate}</p> : null}

      <label>
        Status
        <select name="status" defaultValue={values?.status ?? "PLANNED"} required>
          <option value="PLANNED">Planejada</option>
          <option value="IN_PROGRESS">Em andamento</option>
          <option value="BLOCKED">Bloqueada</option>
          <option value="DONE">Concluída</option>
        </select>
      </label>
      {state.fieldErrors?.status ? <p className="error">{state.fieldErrors.status}</p> : null}

      <label>
        Observações (opcional)
        <textarea name="description" defaultValue={values?.description ?? ""} maxLength={2000} rows={4} />
      </label>
      {state.fieldErrors?.description ? <p className="error">{state.fieldErrors.description}</p> : null}

      {!state.ok && state.message ? <p className="error">{state.message}</p> : null}

      <div className="row">
        <SubmitButton label={hasWarnings ? "Salvar mesmo assim" : submitLabel} />
      </div>
    </form>
  );
}
