import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Field, Input, PageHeading, Select } from '../components/ui';
import { apiRequest } from '../lib/api';
import { fieldA11y } from '../lib/fieldA11y';
import { errorMessage, isUnauthorized } from '../lib/errors';
import {
  PROJECT_COLORS,
  type Project,
  type ProjectInput,
} from '../types/api';

interface FormValues {
  name: string;
  description: string;
  color: string;
  gitlabUrl: string;
}

const EMPTY_VALUES: FormValues = {
  name: '',
  description: '',
  color: '',
  gitlabUrl: '',
};

const FIELD_ORDER = ['name', 'description', 'color', 'gitlabUrl'] as const;

export function ProjectFormPage() {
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
    apiRequest<Project[]>('/projects')
      .then((projects) => {
        if (!active) {
          return;
        }
        const found = projects.find((project) => String(project.id) === id);
        if (!found) {
          setLoadError('Projeto não encontrado.');
          return;
        }
        setValues({
          name: found.name,
          description: found.description ?? '',
          color: found.color ?? '',
          gitlabUrl: found.gitlabUrl ?? '',
        });
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        if (isUnauthorized(cause)) {
          expireSession(`/projects/${id}/edit`);
          return;
        }
        setLoadError(errorMessage(cause, 'Não foi possível carregar o projeto.'));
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

    const payload: ProjectInput = { name: values.name.trim() };
    if (values.description.trim()) {
      payload.description = values.description.trim();
    }
    if (values.color) {
      payload.color = values.color;
    }
    if (values.gitlabUrl.trim()) {
      payload.gitlabUrl = values.gitlabUrl.trim();
    }

    try {
      const saved = await apiRequest<Project>(editing ? `/projects/${id}` : '/projects', {
        method: editing ? 'PUT' : 'POST',
        body: payload,
      });
      navigate('/projects', {
        replace: true,
        state: {
          notice: editing
            ? `Projeto "${saved.name}" atualizado.`
            : `Projeto "${saved.name}" criado.`,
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
      setFormError(errorMessage(cause, 'Não foi possível salvar o projeto.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeading
        description="Nome é obrigatório; descrição, cor e link do GitLab são opcionais."
      >
        {editing ? 'Editar projeto' : 'Cadastrar projeto'}
      </PageHeading>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          <span aria-hidden="true">◌</span>
          Carregando projeto…
        </p>
      ) : null}

      {loadError ? (
        <Alert role="alert" title="Não foi possível abrir o projeto">
          <p>{loadError}</p>
          <Link className="mt-2 inline-block text-sm font-semibold underline" to="/projects">
            Voltar para projetos
          </Link>
        </Alert>
      ) : null}

      {!loading && !loadError ? (
        <form
          aria-busy={saving || undefined}
          className="max-w-2xl space-y-5 rounded-xl border border-line bg-panel p-6 shadow-panel"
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

          <Field error={fieldErrors.description} htmlFor="description" label="Descrição">
            <textarea
              aria-describedby={fieldA11y(fieldErrors, 'description')['aria-describedby']}
              aria-invalid={fieldA11y(fieldErrors, 'description')['aria-invalid']}
              className="field-input min-h-24"
              id="description"
              name="description"
              onChange={(event) => update('description', event.target.value)}
              value={values.description}
            />
          </Field>

          <Field error={fieldErrors.color} htmlFor="color" label="Cor de identificação">
            <Select
              {...fieldA11y(fieldErrors, 'color')}
              id="color"
              name="color"
              onChange={(event) => update('color', event.target.value)}
              value={values.color}
            >
              <option value="">Sem cor</option>
              {PROJECT_COLORS.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </Select>
          </Field>

          <Field error={fieldErrors.gitlabUrl} htmlFor="gitlabUrl" label="Link do GitLab">
            <Input
              {...fieldA11y(fieldErrors, 'gitlabUrl')}
              id="gitlabUrl"
              name="gitlabUrl"
              onChange={(event) => update('gitlabUrl', event.target.value)}
              type="url"
              value={values.gitlabUrl}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Button loading={saving} type="submit">
              Salvar projeto
            </Button>
            <Link className="text-sm font-semibold text-ink underline" to="/projects">
              Cancelar
            </Link>
          </div>
        </form>
      ) : null}
    </div>
  );
}
