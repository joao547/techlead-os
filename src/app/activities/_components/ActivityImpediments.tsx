"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useState } from "react";
import type { ImpedimentActionState } from "@/app/activities/impediment-actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type ImpedimentItem = {
  id: string;
  reason: string;
  resolution: string | null;
  isResolved: boolean;
  createdAt: string;
  resolvedAt: string | null;
  createdByName?: string | null;
  resolvedByName?: string | null;
};

type ResolveAction = (
  activityId: string,
  impedimentId: string,
  state: ImpedimentActionState,
  formData: FormData,
) => Promise<ImpedimentActionState>;

type Props = {
  activityId: string;
  canManage: boolean;
  impediments: ImpedimentItem[];
  createAction: (state: ImpedimentActionState, formData: FormData) => Promise<ImpedimentActionState>;
  resolveAction: ResolveAction;
};

const initialState: ImpedimentActionState = { ok: true };

function Submit({ label, pendingLabel, variant = "default" }: { label: string; pendingLabel: string; variant?: "default" | "outline" | "secondary" }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant={variant} disabled={pending}>{pending ? pendingLabel : label}</Button>;
}

function CreateImpedimentForm({ action }: { action: Props["createAction"] }) {
  const [state, formAction] = useActionState(action, initialState);
  return (
    <form action={formAction} className="space-y-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
      <div className="space-y-2">
        <Label htmlFor="reason">Justificativa do impedimento</Label>
        <Textarea id="reason" name="reason" required maxLength={1000} placeholder="Descreva o que está impedindo a atividade..." />
        {state.fieldErrors?.reason ? <p className="text-[13px] text-error">{state.fieldErrors.reason}</p> : null}
      </div>
      {!state.ok && state.message ? <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      {state.ok && state.message ? <Alert><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      <div className="flex justify-end">
        <Submit label="Adicionar impedimento" pendingLabel="Salvando..." />
      </div>
    </form>
  );
}

function ResolveImpedimentForm({
  action,
  onCancel,
  impedimentId,
}: {
  action: (state: ImpedimentActionState, formData: FormData) => Promise<ImpedimentActionState>;
  onCancel: () => void;
  impedimentId: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const fieldId = `resolution-${impedimentId}`;
  return (
    <form action={formAction} className="mt-3 space-y-3 rounded-md border border-outline-variant bg-surface-container-lowest p-3">
      <div className="space-y-2">
        <Label htmlFor={fieldId}>Como o impedimenão foi resolvido?</Label>
        <Textarea id={fieldId} name="resolution" required maxLength={1000} placeholder="Descreva como o impedimenão foi resolvido..." />
        {state.fieldErrors?.resolution ? <p className="text-[13px] text-error">{state.fieldErrors.resolution}</p> : null}
      </div>
      {!state.ok && state.message ? <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert> : null}
      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Submit label="Confirmar resolução" pendingLabel="Salvando..." />
      </div>
    </form>
  );
}

export function ActivityImpediments({ activityId, canManage, impediments, createAction, resolveAction }: Props) {
  const [openResolveId, setOpenResolveId] = useState<string | null>(null);
  const openItems = impediments.filter((i) => !i.isResolved);
  const resolvedItems = impediments.filter((i) => i.isResolved);

  return (
    <Card className="border-outline-variant bg-surface-container-lowest">
      <CardHeader className="border-b border-outline-variant">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="font-display text-[18px]">Impedimentos</CardTitle>
            <CardDescription>Registre impedimentos e como foram resolvidos. O histórico é mantido.</CardDescription>
          </div>
          <Badge variant={openItems.length > 0 ? "warning" : "secondary"}>{openItems.length} aberto(s)</Badge>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-5">
        {canManage ? <CreateImpedimentForm action={createAction} /> : null}

        <div className="space-y-3">
          <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Abertos</p>
          {openItems.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Nenhum impedimento aberto.</p>
          ) : (
            <ul className="space-y-3">
              {openItems.map((item) => (
                <li key={item.id} className="rounded-md border border-warning/30 bg-warning-container/20 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="warning">Aberto</Badge>
                        <span className="text-[12px] text-on-surface-variant">
                          Registrado em {item.createdAt}{item.createdByName ? ` por ${item.createdByName}` : ""}
                        </span>
                      </div>
                      <p className="text-[14px] text-on-surface whitespace-pre-wrap">{item.reason}</p>
                    </div>
                    {canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setOpenResolveId((cur) => (cur === item.id ? null : item.id))}
                      >
                        {openResolveId === item.id ? "Fechar" : "Resolver"}
                      </Button>
                    ) : null}
                  </div>
                  {canManage && openResolveId === item.id ? (
                    <ResolveImpedimentForm
                      key={item.id}
                      impedimentId={item.id}
                      action={resolveAction.bind(null, activityId, item.id)}
                      onCancel={() => setOpenResolveId(null)}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3 border-t border-outline-variant pt-4">
          <p className="text-[12px] font-semibold tracking-[0.2px] text-on-surface-variant">Resolvidos</p>
          {resolvedItems.length === 0 ? (
            <p className="text-sm text-on-surface-variant">Nenhum impedimento resolvido.</p>
          ) : (
            <ul className="space-y-3">
              {resolvedItems.map((item) => (
                <li key={item.id} className="rounded-md border border-outline-variant bg-surface-container-low p-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Resolvido</Badge>
                    <span className="text-[12px] text-on-surface-variant">
                      Resolvido em {item.resolvedAt ?? "-"}{item.resolvedByName ? ` por ${item.resolvedByName}` : ""}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Justificativa:</span> {item.reason}
                  </p>
                  <p className="mt-1 text-[13px] text-on-surface-variant">
                    <span className="font-semibold text-on-surface">Resolução:</span> {item.resolution}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
