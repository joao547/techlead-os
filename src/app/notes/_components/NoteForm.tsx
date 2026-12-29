"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { NoteActionState } from "@/app/notes/actions";
import { NOTE_CONTENT_MAX_LENGTH, NOTE_TITLE_MAX_LENGTH } from "@/lib/notes";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  action: (state: NoteActionState, formData: FormData) => Promise<NoteActionState>;
  submitLabel: string;
  teamId?: string | null;
  backHref: string;
  defaultValues?: {
    title: string;
    content: string;
    isPublic: boolean;
  };
};

const initialState: NoteActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Salvando..." : label}
    </Button>
  );
}

export function NoteForm({ action, submitLabel, teamId, backHref, defaultValues }: Props) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="teamId" value={teamId ?? ""} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Título (opcional)</Label>
        <Input
          id="title"
          name="title"
          defaultValue={defaultValues?.title ?? ""}
          maxLength={NOTE_TITLE_MAX_LENGTH}
          placeholder="Ex.: Decisões da reunião de planning"
          aria-invalid={state.fieldErrors?.title ? true : undefined}
          aria-describedby={state.fieldErrors?.title ? "title-hint title-error" : "title-hint"}
        />
        <p id="title-hint" className="text-[12px] leading-4 text-on-surface-variant">
          Opcional. Se vazio, usamos o início do texto da anotação.
        </p>
        {state.fieldErrors?.title ? (
          <p id="title-error" className="text-[13px] leading-5 text-error">{state.fieldErrors.title}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="content">Conteúdo *</Label>
        <Textarea
          id="content"
          name="content"
          defaultValue={defaultValues?.content ?? ""}
          required
          maxLength={NOTE_CONTENT_MAX_LENGTH}
          rows={12}
          placeholder="Escreva sua anotação..."
          aria-invalid={state.fieldErrors?.content ? true : undefined}
          aria-describedby={state.fieldErrors?.content ? "content-hint content-error" : "content-hint"}
        />
        <p id="content-hint" className="text-[12px] leading-4 text-on-surface-variant">
          Obrigatório. Máximo de 10.000 caracteres.
        </p>
        {state.fieldErrors?.content ? (
          <p id="content-error" className="text-[13px] leading-5 text-error">{state.fieldErrors.content}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="isPublic"
          className="flex items-start gap-3 rounded-md border border-outline-variant bg-surface-container-low px-3 py-2.5 text-[14px] text-on-surface"
        >
          <input
            id="isPublic"
            type="checkbox"
            name="isPublic"
            defaultChecked={defaultValues?.isPublic ?? false}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-outline-variant accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"
            aria-invalid={state.fieldErrors?.isPublic ? true : undefined}
            aria-describedby={state.fieldErrors?.isPublic ? "isPublic-hint isPublic-error" : "isPublic-hint"}
          />
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold leading-5">Tornar anotação pública</span>
            <span id="isPublic-hint" className="text-[12px] leading-4 text-on-surface-variant">
              Anotações públicas podem ser lidas por todos os usuários autenticados, mas só você pode editá-las ou excluí-las.
            </span>
          </span>
        </label>
        {state.fieldErrors?.isPublic ? (
          <p id="isPublic-error" className="text-[13px] leading-5 text-error">{state.fieldErrors.isPublic}</p>
        ) : null}
      </div>

      {!state.ok && state.message ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-5">
        <Button asChild variant="outline" type="button">
          <Link href={backHref}>Cancelar</Link>
        </Button>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}