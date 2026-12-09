"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import type { DailyActionState } from "@/app/daily/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type TeamMemberOption = { id: string; name: string; roleTitle: string; status: "ACTIVE" | "INACTIVE" };

type Props = {
  action: (state: DailyActionState, formData: FormData) => Promise<DailyActionState>;
  submitLabel: string;
  teamMembers: TeamMemberOption[];
  isEdit?: boolean;
  defaultValues?: {
    teamMemberId: string;
    date: string;
    yesterday: string;
    today: string;
    impediments: string;
    notes: string;
  };
};

const initialState: DailyActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function DailyEntryForm({ action, submitLabel, teamMembers, defaultValues, isEdit = false }: Props) {
  const [state, formAction] = useFormState(action, initialState);

  return (
    <form action={formAction}>
      <Card className="max-w-4xl">
        <CardHeader>
          <CardTitle>{isEdit ? "Editar registro da daily" : "Novo registro da daily"}</CardTitle>
          <CardDescription>Preencha o que foi feito, o plano para hoje e eventuais impedimentos.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="teamMemberId">Pessoa</Label>
              <Select id="teamMemberId" name="teamMemberId" defaultValue={defaultValues?.teamMemberId ?? ""} required>
                <option value="">Selecione...</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}</option>
                ))}
              </Select>
              {state.fieldErrors?.teamMemberId ? <p className="text-[13px] text-error">{state.fieldErrors.teamMemberId}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Data (dia útil)</Label>
              <Input id="date" name="date" type="date" defaultValue={defaultValues?.date ?? ""} required />
              <p className="text-[12px] text-on-surface-variant">Somente segunda a sexta.</p>
              {state.fieldErrors?.date ? <p className="text-[13px] text-error">{state.fieldErrors.date}</p> : null}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="yesterday">O que fiz ontem</Label>
              <Textarea id="yesterday" name="yesterday" required maxLength={2000} rows={5} defaultValue={defaultValues?.yesterday ?? ""} />
              {state.fieldErrors?.yesterday ? <p className="text-[13px] text-error">{state.fieldErrors.yesterday}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="today">O que vou fazer hoje</Label>
              <Textarea id="today" name="today" required maxLength={2000} rows={5} defaultValue={defaultValues?.today ?? ""} />
              {state.fieldErrors?.today ? <p className="text-[13px] text-error">{state.fieldErrors.today}</p> : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="impediments">Impedimentos / bloqueios (opcional)</Label>
            <Textarea id="impediments" name="impediments" maxLength={2000} rows={3} defaultValue={defaultValues?.impediments ?? ""} placeholder="Descreva bloqueios, dependências ou riscos..." />
            {state.fieldErrors?.impediments ? <p className="text-[13px] text-error">{state.fieldErrors.impediments}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações (opcional)</Label>
            <Textarea id="notes" name="notes" maxLength={2000} rows={3} defaultValue={defaultValues?.notes ?? ""} />
            {state.fieldErrors?.notes ? <p className="text-[13px] text-error">{state.fieldErrors.notes}</p> : null}
          </div>

          {!state.ok && state.message ? <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert> : null}

          <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
            <Button asChild variant="outline" type="button"><Link href="/daily">Cancelar</Link></Button>
            <SubmitButton label={submitLabel} />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
