"use client";

import { useFormState, useFormStatus } from "react-dom";
import type { SettingsActionState } from "../actions";

type Props = {
  action: (state: SettingsActionState, formData: FormData) => Promise<SettingsActionState>;
  defaultValue: number;
};

const initialState: SettingsActionState = { ok: true };

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar configuração"}</button>;
}

export function AvailabilityRiskDaysForm({ action, defaultValue }: Props) {
  const [state, formAction] = useFormState(action, initialState);
  const value = state.riskDays ?? defaultValue;

  return (
    <form action={formAction} className="stack" style={{ maxWidth: 420 }}>
      <label>
        Limite de risco próximo (dias)
        <input
          type="number"
          name="availabilityRiskDays"
          min={0}
          step={1}
          defaultValue={value}
          required
        />
      </label>
      <p className="muted" style={{ margin: 0 }}>
        O sistema avisará quando uma atividade terminar até esse número de dias antes do início de uma folga/férias.
      </p>
      {state.message ? <p className={state.ok ? "muted" : "error"}>{state.message}</p> : null}
      <div className="row">
        <SubmitButton />
      </div>
    </form>
  );
}
