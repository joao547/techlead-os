"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import type { DailyActionState } from "@/app/daily/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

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

function parseItems(text: string | undefined): string[] {
  if (!text) return [];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-*•]\s+/, "").trim())
    .filter(Boolean);
  return lines;
}

function serializeItems(items: string[]): string {
  return items.map((i) => `- ${i}`).join("\n");
}

function ItemListEditor({
  label,
  name,
  required,
  placeholder,
  hint,
  error,
  value,
  onChange,
  tone = "default",
}: {
  label: string;
  name: string;
  required?: boolean;
  placeholder: string;
  hint: string;
  error?: string;
  value: string[];
  onChange: (next: string[]) => void;
  tone?: "default" | "warning";
}) {
  const [draft, setDraft] = useState("");

  function addItem() {
    const normalized = draft.trim().replace(/\s+/g, " ");
    if (!normalized) return;
    onChange([...value, normalized]);
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addItem();
    }
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`${name}-draft`}>{label}{required ? " *" : " (opcional)"}</Label>
      <input type="hidden" name={name} value={serializeItems(value)} />
      <ul className="space-y-2">
        {value.map((item, index) => (
          <li
            key={`${name}-${index}-${item}`}
            className={
              tone === "warning"
                ? "flex items-start justify-between gap-3 rounded-md border border-warning/40 bg-warning-container/40 px-3 py-2 text-sm text-on-warning-container"
                : "flex items-start justify-between gap-3 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-on-surface"
            }
          >
            <span className="min-w-0 flex-1 break-words"><span className="mr-2 text-on-surface-variant">•</span>{item}</span>
            <button
              type="button"
              aria-label={`Remover item de ${label}`}
              onClick={() => removeAt(index)}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        <Input
          id={`${name}-draft`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          maxLength={300}
        />
        <Button type="button" variant="outline" onClick={addItem} className="shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adicionar
        </Button>
      </div>
      <p className="text-[12px] text-on-surface-variant">{hint}</p>
      {error ? <p className="text-[13px] text-error">{error}</p> : null}
    </div>
  );
}

export function DailyEntryForm({ action, submitLabel, teamMembers, defaultValues, isEdit = false }: Props) {
  const sp = useSearchParams();
  const teamId = sp.get("teamId");
  const cancelHref = teamId ? `/daily?teamId=${encodeURIComponent(teamId)}` : "/daily";
  const [state, formAction] = useActionState(action, initialState);
  const [yesterdayItems, setYesterdayItems] = useState<string[]>(() => parseItems(defaultValues?.yesterday));
  const [todayItems, setTodayItems] = useState<string[]>(() => parseItems(defaultValues?.today));
  const [impedimentItems, setImpedimentItems] = useState<string[]>(() => parseItems(defaultValues?.impediments));
  const [notesItems, setNotesItems] = useState<string[]>(() => parseItems(defaultValues?.notes));

  const selectedMember = useMemo(
    () => teamMembers.find((m) => m.id === (defaultValues?.teamMemberId ?? "")),
    [teamMembers, defaultValues?.teamMemberId],
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="teamId" value={teamId ?? ""} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] items-start">
        <Card className="max-w-none border-outline-variant bg-surface-container-lowest">
          <CardHeader>
            <CardTitle>{isEdit ? "Editar registro da daily" : "Registrar daily"}</CardTitle>
            <CardDescription>
              1 registro por pessoa em dias úteis (segunda a sexta). Adicione cada ponto e pressione Enter.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="teamMemberId">Membro do time *</Label>
                <Select id="teamMemberId" name="teamMemberId" defaultValue={defaultValues?.teamMemberId ?? ""} required>
                  <option value="">Selecione...</option>
                  {teamMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.roleTitle}){m.status === "INACTIVE" ? " - Inativo" : ""}</option>
                  ))}
                </Select>
                {state.fieldErrors?.teamMemberId ? <p className="text-[13px] text-error">{state.fieldErrors.teamMemberId}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">Data da daily *</Label>
                <Input id="date" name="date" type="date" defaultValue={defaultValues?.date ?? ""} required />
                <p className="text-[12px] text-on-surface-variant">Somente dias úteis (segunda a sexta).</p>
                {state.fieldErrors?.date ? <p className="text-[13px] text-error">{state.fieldErrors.date}</p> : null}
              </div>
            </div>

            <ItemListEditor
              label="O que fiz ontem"
              name="yesterday"
              required
              placeholder="Digite um item e pressione Enter..."
              hint="Registre cada entrega/atividade como um item separado."
              error={state.fieldErrors?.yesterday}
              value={yesterdayItems}
              onChange={setYesterdayItems}
            />

            <ItemListEditor
              label="O que vou fazer hoje"
              name="today"
              required
              placeholder="Digite um item e pressione Enter..."
              hint="Registre o plano do dia em itens objetivos."
              error={state.fieldErrors?.today}
              value={todayItems}
              onChange={setTodayItems}
            />

            <ItemListEditor
              label="Impedimentos / bloqueios"
              name="impediments"
              placeholder="Digite um bloqueio e pressione Enter..."
              hint="Opcional. Use para dependências, acessos, riscos ou bloqueios."
              error={state.fieldErrors?.impediments}
              value={impedimentItems}
              onChange={setImpedimentItems}
              tone="warning"
            />

            <ItemListEditor
              label="Observações"
              name="notes"
              placeholder="Digite uma observação e pressione Enter..."
              hint="Opcional. Registre observalues rápidas da reunião como itens."
              error={state.fieldErrors?.notes}
              value={notesItems}
              onChange={setNotesItems}
            />

            {!state.ok && state.message ? <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert> : null}

            <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
              <Button asChild variant="outline" type="button"><Link href={cancelHref}>Cancelar</Link></Button>
              <SubmitButton label={submitLabel} />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-outline-variant bg-surface-container-lowest">
            <CardHeader className="pb-3">
              <CardTitle className="text-[20px]">Contexto rápido</CardTitle>
              <CardDescription>Dicas para manter a daily objetiva.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-on-surface-variant">
              <p>• Digite cada ponto e pressione <span className="font-medium text-on-surface">Enter</span> para adicionar.</p>
              <p>• Use um item por atividade/tópico para fácilitar a leitura no painel.</p>
              <p>• O campo de impedimentos alimenta o resumo do dashboard.</p>
              {selectedMember ? <p>• Editando contexto de: <span className="font-medium text-on-surface">{selectedMember.name}</span>.</p> : null}
            </CardContent>
          </Card>

          <Card className="border-outline-variant bg-surface-container-low">
            <CardHeader className="pb-3">
              <CardTitle className="text-[18px]">Registro rápido</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-on-surface-variant">
              <p>• Somente dias úteis (segunda a sexta).</p>
              <p>• 1 registro por pessoa por dia.</p>
              <p>• Tech Lead pode editar registros.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
