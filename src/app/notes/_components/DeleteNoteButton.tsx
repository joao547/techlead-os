"use client";

import { useActionState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { deleteNoteAction, type NoteActionState } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";

type Props = {
  noteId: string;
  teamId?: string | null;
};

const initialState: NoteActionState = { ok: true };

function DeleteSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="ghost"
      size="sm"
      disabled={pending}
      className="text-error hover:bg-error-container/40 hover:text-on-error-container"
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
      {pending ? "Excluindo..." : "Excluir"}
    </Button>
  );
}

export function DeleteNoteButton({ noteId, teamId }: Props) {
  const [state, formAction] = useActionState(deleteNoteAction, initialState);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Excluir esta anotação?")) {
      event.preventDefault();
    }
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col items-end gap-1">
      <input type="hidden" name="noteId" value={noteId} />
      <input type="hidden" name="teamId" value={teamId ?? ""} />
      <DeleteSubmitButton />
      {!state.ok && state.message ? (
        <p role="alert" className="text-[12px] leading-4 text-error">{state.message}</p>
      ) : null}
    </form>
  );
}