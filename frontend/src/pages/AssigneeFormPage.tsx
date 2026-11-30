import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Field, Input, PageHeading } from '../components/ui';
import { apiRequest } from '../lib/api';
import { fieldA11y } from '../lib/fieldA11y';
import { errorMessage, isUnauthorized } from '../lib/errors';
import type { Assignee, AssigneeInput } from '../types/api';

interface FormValues {
  name: string;
  email: string;
}

const EMPTY_VALUES: FormValues = { name: '', email: '' };

const FIELD_ORDER = ['name', 'email'] as const;

export function AssigneeFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { expireSession } = useAuth();
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) {
      return;
    }

    let active = true;
    setLoading(true);
    apiRequest<Assignee[]>('/assignees')
      .then((assignees) => {
        if (!active) {
          return;
        }
        const found = assignees.find((assignee) => String(assignee.id) === id);
        if (!found) {
          setLoadError('Responsável não encontrado.');
          return;
        }
        setValues({ name: found.name, email: found.email ?? '' });
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        if (isUnauthorized(cause)) {
          expireSession(`/assignees/${id}/edit`);
          return;
        }
        setLoadError(errorMessage(cause, 'Não foi possível carregar o responsável.'));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [expireSession, id]);

  useEffect(() => {
    const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
    }
  }, [fieldErrors]);

  function update(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setFormError(null);

    const payload: AssigneeInput = { name: values.name.trim() };
    if (values.email.trim()) {
      payload.email = values.email.trim();
    }

    try {
      const saved = await apiRequest<Assignee>(editing ? `/assignees/${id}` : '/assignees', {
        method: editing ? 'PUT' : 'POST',
        body: payload,
      });
      navigate('/assignees', {
        replace: true,
        state: {
          notice: editing
            ? `Responsável "${saved.name}" atualizado.`
            : `Responsável "${saved.name}" cadastrado.`,
        },
      });
    } catch (cause) {
      if (isUnauthorized(cause)) {
        expireSession();
        return;
      }
      if (cause instanceof Error && 'fieldErrors' in cause) {
        setFieldErrors(
          (cause as { fieldErrors?: Record<string, string> }).fieldErrors ?? {},
        );
      }
      setFormError(errorMessage(cause, 'Não foi possível salvar o responsável.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeading description="Nome é obrigatório; e-mail é opcional.">
        {editing ? 'Editar responsável' : 'Cadastrar responsável'}
      </PageHeading>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          <span aria-hidden="true">◌</span>
          Carregando responsável…
        </p>
      ) : null}

      {loadError ? (
        <Alert role="alert" title="Não foi possível abrir o responsável">
          <p>{loadError}</p>
          <Link className="mt-2 inline-block text-sm font-semibold underline" to="/assignees">
            Voltar para responsáveis
          </Link>
        </Alert>
      ) : null}

      {!loading && !loadError ? (
        <form
          aria-busy={saving || undefined}
          className="max-w-xl space-y-5 rounded-xl border border-line bg-panel p-6 shadow-panel"
          onSubmit={(event) => void handleSubmit(event)}
        >
          {formError ? (
            <Alert role="alert" title="Revise os dados">
              {formError}
            </Alert>
          ) : null}

          <Field error={fieldErrors.name} htmlFor="name" label="Nome">
            <Input
              {...fieldA11y(fieldErrors, 'name')}
              id="name"
              name="name"
              onChange={(event) => update('name', event.target.value)}
              required
              value={values.name}
            />
          </Field>

          <Field error={fieldErrors.email} htmlFor="email" label="E-mail">
            <Input
              {...fieldA11y(fieldErrors, 'email')}
              id="email"
              name="email"
              onChange={(event) => update('email', event.target.value)}
              type="email"
              value={values.email}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Button loading={saving} type="submit">
              Salvar responsável
            </Button>
            <Link className="text-sm font-semibold text-ink underline" to="/assignees">
              Cancelar
            </Link>
          </div>
        </form>
      ) : null}
    </div>
  );
}
