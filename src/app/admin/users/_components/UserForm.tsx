"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { UserActionState } from "../actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Props = {
  action: (state: UserActionState, formData: FormData) => Promise<UserActionState>;
  submitLabel: string;
  defaultVações?: {
    name: string;
    email: string;
    role: "TECH_LEAD" | "DEVELOPER";
    isActive: boolean;
  };
  isEdit?: boolean;
};

const initialState: UserActionState = { ok: true };

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Salvando..." : label}</Button>;
}

export function UserForm({ action, submitLabel, defaultVações, isEdit = false }: Props) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction}>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{isEdit ? "Dados do usuário" : "Novo usuário de acesso"}</CardTitle>
          <CardDescription>
            {isEdit ? "Atualize dados, perfil, status ou redefina a senha." : "Crie um acesso para Tech Lead ou Desenvolvedor."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" defaultValue={defaultVações?.name ?? ""} required maxLength={120} autoComplete="name" />
            {state.fieldErrors?.name ? <p className="text-[13px] text-error" role="status">{state.fieldErrors.name}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" defaultValue={defaultVações?.email ?? ""} required autoComplete="email" spellCheck={false} />
            {state.fieldErrors?.email ? <p className="text-[13px] text-error" role="status">{state.fieldErrors.email}</p> : null}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="role">Perfil</Label>
              <Select id="role" name="role" defaultValue={defaultVações?.role ?? "DEVELOPER"} required>
                <option value="DEVELOPER">Desenvolvedor</option>
                <option value="TECH_LEAD">Tech Lead</option>
              </Select>
              {state.fieldErrors?.role ? <p className="text-[13px] text-error" role="status">{state.fieldErrors.role}</p> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="isActive">Status</Label>
              <Select id="isActive" name="isActive" defaultValue={(defaultVações?.isActive ?? true) ? "true" : "false"}>
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{isEdit ? "Nova senha (opcional)" : "Senha inicial"}</Label>
            <Input id="password" name="password" type="password" required={!isEdit} minLength={8} placeholder={isEdit ? "Deixe em branco para manter" : "Mínimo 8 caracteres"} autoComplete={isEdit ? "new-password" : "new-password"} />
            <p className="text-[12px] text-on-surface-variant">{isEdit ? "Preencha apenas se quiser redefinir a senha." : "Mínimo de 8 caracteres."}</p>
            {state.fieldErrors?.password ? <p className="text-[13px] text-error" role="status">{state.fieldErrors.password}</p> : null}
          </div>

          {!state.ok && state.message ? (
            <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>
          ) : null}

          <div className="flex items-center justify-end gap-3 border-t border-outline-variant pt-4">
            <Button asChild variant="outline" type="button"><Link href="/admin/users">Cancelar</Link></Button>
            <SubmitButton label={submitLabel} />
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
