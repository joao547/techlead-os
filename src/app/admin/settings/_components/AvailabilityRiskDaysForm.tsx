"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { SettingsActionState } from "../actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  action: (state: SettingsActionState, formData: FormData) => Promise<SettingsActionState>;
  defaultValue: number;
};

const initialState: SettingsActionState = { ok: true };

function SubmitButton() {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar configuração"}</Button>;
}

export function AvailabilityRiskDaysForm({ action, defaultValue }: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const value = state.riskDays ?? defaultValue;

  return (
    <form action={formAction} className="max-w-md space-y-4">
      <div className="space-y-2">
        <Label htmlFor="availabilityRiskDays">Limite de risco próximo (dias)</Label>
        <Input
          id="availabilityRiskDays"
          type="number"
          name="availabilityRiskDays"
          min={0}
          step={1}
          defaultValue={value}
          required
        />
        <p className="text-sm text-on-surface-variant">
          O sistema avisará quando uma atividade terminar até esse número de dias ações do início de uma folga/férias.
        </p>
      </div>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "destructive"} aria-live="polite">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <SubmitButton />
    </form>
  );
}
