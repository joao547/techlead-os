import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Field, Input, PageHeading } from '../components/ui';
import { fieldA11y } from '../lib/fieldA11y';
import { ApiError } from '../lib/api';

interface LoginLocationState {
  from?: string;
  sessionExpired?: boolean;
}

export function LoginPage() {
  const { signIn, sessionExpiredFrom } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LoginLocationState;
  const usernameRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    const destination =
      state.from && state.from !== '/login'
        ? state.from
        : (sessionExpiredFrom ?? '/projects');

    try {
      await signIn(username, password);
      navigate(destination, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fieldErrors);
        setFormError(error.status === 401 ? 'Usuário ou senha inválidos.' : error.message);
      } else {
        setFormError('Não foi possível entrar. Tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[minmax(20rem,38%)_1fr]">
      <section className="flex flex-col justify-between bg-rail px-7 py-10 text-white sm:px-10 lg:min-h-screen">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight">
            TechLead <span className="text-signal">OS</span>
          </p>
          <p className="mt-6 max-w-sm font-display text-3xl font-semibold leading-tight">
            Projetos, responsáveis e prazos em um painel só.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
            Uso pessoal do Tech Leader. A sessão fica apenas em um cookie HttpOnly do navegador.
          </p>
        </div>
        <ul className="mt-12 space-y-3 border-t border-white/15 pt-6 text-sm text-slate-200">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="text-signal">
              ✓
            </span>
            Projetos ativos e arquivados
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="text-signal">
              ✓
            </span>
            Responsáveis e avisos de pendências
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="text-signal">
              ✓
            </span>
            Histórico de alterações rastreável
          </li>
        </ul>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <PageHeading description="Acesso restrito ao Tech Leader.">Entrar no TechLead OS</PageHeading>

          {state.sessionExpired || sessionExpiredFrom ? (
            <div className="mb-4">
              <Alert role="status" tone="warning" title="Sessão encerrada">
                Sua sessão expirou. Entre novamente para continuar.
              </Alert>
            </div>
          ) : null}

          {formError ? (
            <div className="mb-4">
              <Alert role="alert" title="Não foi possível entrar">
                {formError}
              </Alert>
            </div>
          ) : null}

          <form
            aria-busy={submitting || undefined}
            className="space-y-5 rounded-xl border border-line bg-panel p-6 shadow-panel"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <Field error={fieldErrors.username} htmlFor="username" label="Usuário">
              <Input
                {...fieldA11y(fieldErrors, 'username')}
                autoComplete="username"
                id="username"
                name="username"
                onChange={(event) => setUsername(event.target.value)}
                ref={usernameRef}
                required
                value={username}
              />
            </Field>

            <Field error={fieldErrors.password} htmlFor="password" label="Senha">
              <Input
                {...fieldA11y(fieldErrors, 'password')}
                autoComplete="current-password"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </Field>

            <Button className="w-full" loading={submitting} type="submit">
              Entrar
            </Button>
          </form>

          <p className="mt-4 text-xs leading-5 text-muted">
            Não há cadastro público, opção de lembrar-me nem recuperação por e-mail nesta aplicação.
          </p>
        </div>
      </section>
    </main>
  );
}
