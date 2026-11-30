import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import {
  PROJECT_STATUS_FILTERS,
  readStatusFilter,
  withStatusFilter,
} from '../catalogs/statusFilter';
import { useCatalogList } from '../catalogs/useCatalogList';
import { Alert, Button, PageHeading, Select, StatusBadge, Timestamp } from '../components/ui';
import { apiRequest } from '../lib/api';
import { errorMessage, isUnauthorized } from '../lib/errors';
import type { EntityId, Project } from '../types/api';

const PROJECT_COLOR_STYLES: Record<string, string> = {
  BLUE: 'bg-blue-500',
  GREEN: 'bg-green-500',
  AMBER: 'bg-amber-500',
  RED: 'bg-red-500',
  PURPLE: 'bg-purple-500',
  TEAL: 'bg-teal-500',
};

interface ProjectsLocationState {
  notice?: string;
}

export function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = readStatusFilter(searchParams, PROJECT_STATUS_FILTERS);
  const { items, loading, error, reload } = useCatalogList<Project>('projects', statusFilter);
  const { expireSession } = useAuth();
  const location = useLocation();
  const routeNotice = (location.state as ProjectsLocationState | null)?.notice;
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<EntityId | null>(null);

  function changeStatusFilter(value: string) {
    setSearchParams((current) => withStatusFilter(current, value), {
      state: location.state,
    });
  }

  async function changeStatus(project: Project) {
    setActionError(null);
    setActionNotice(null);
    setBusyId(project.id);

    const archiving = project.status === 'ACTIVE';
    const path = archiving ? 'archive' : 'reactivate';

    try {
      const updated = await apiRequest<Project>(`/projects/${project.id}/${path}`, {
        method: 'POST',
      });
      reload();
      setActionNotice(
        archiving
          ? `Projeto "${updated.name}" arquivado.`
          : `Projeto "${updated.name}" reativado.`,
      );
    } catch (cause) {
      if (isUnauthorized(cause)) {
        expireSession(`${location.pathname}${location.search}`);
        return;
      }
      setActionError(errorMessage(cause, 'Não foi possível alterar o status do projeto.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeading
        description="Cadastre, edite e controle o status dos projetos acompanhados pelo painel."
      >
        Projetos
      </PageHeading>

      {routeNotice ? (
        <div className="mb-4">
          <Alert role="status" tone="info">
            {routeNotice}
          </Alert>
        </div>
      ) : null}

      {actionNotice ? (
        <div className="mb-4">
          <Alert role="status" tone="info">
            {actionNotice}
          </Alert>
        </div>
      ) : null}

      {actionError ? (
        <div className="mb-4">
          <Alert role="alert" title="Operação não concluída">
            {actionError}
          </Alert>
        </div>
      ) : null}

      <section className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-xs">
          <label className="field-label" htmlFor="project-status-filter">
            Filtrar por status
          </label>
          <Select
            id="project-status-filter"
            onChange={(event) => changeStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option value="">Todos</option>
            <option value="ACTIVE">Ativo</option>
            <option value="ARCHIVED">Arquivado</option>
          </Select>
        </div>
        <Link
          className="inline-flex items-center justify-center rounded-md border border-ink bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-rail sm:self-end"
          to="/projects/new"
        >
          Novo projeto
        </Link>
      </section>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          <span aria-hidden="true">◌</span>
          Carregando projetos…
        </p>
      ) : null}

      {error ? (
        <Alert role="alert" title="Não foi possível carregar os projetos">
          <p>{error}</p>
          <Button className="mt-2" onClick={reload} variant="secondary">
            Tentar novamente
          </Button>
        </Alert>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-panel px-6 py-12 text-center">
          <p className="font-semibold">Nenhum projeto encontrado para este filtro.</p>
          <p className="mt-1 text-sm text-muted">Ajuste o filtro ou cadastre um novo projeto.</p>
          <Link className="mt-4 inline-block text-sm font-semibold text-signal underline" to="/projects/new">
            Cadastrar projeto
          </Link>
        </div>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-panel shadow-panel">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <caption className="sr-only">Projetos cadastrados</caption>
            <thead className="border-b border-line bg-canvas text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold" scope="col">Projeto</th>
                <th className="px-4 py-3 font-semibold" scope="col">Status</th>
                <th className="px-4 py-3 font-semibold" scope="col">Cor</th>
                <th className="px-4 py-3 font-semibold" scope="col">Cadastro</th>
                <th className="px-4 py-3 font-semibold" scope="col">Atualização</th>
                <th className="px-4 py-3 font-semibold" scope="col">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((project) => (
                <tr key={String(project.id)}>
                  <td className="px-4 py-4">
                    <p className="font-semibold">{project.name}</p>
                    {project.gitlabUrl ? (
                      <a
                        className="text-xs text-signal underline"
                        href={project.gitlabUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        GitLab
                      </a>
                    ) : null}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={project.status} />
                  </td>
                  <td className="px-4 py-4">
                    {project.color ? (
                      <span className="inline-flex items-center gap-2 text-xs">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${PROJECT_COLOR_STYLES[project.color] ?? 'bg-slate-400'}`}
                        />
                        {project.color}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">Sem cor</span>
                    )}
                  </td>
                  <td className="px-4 py-4"><Timestamp value={project.createdAt} /></td>
                  <td className="px-4 py-4"><Timestamp value={project.updatedAt} /></td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        className="text-sm font-semibold text-ink underline"
                        to={`/projects/${project.id}/edit`}
                      >
                        Editar
                      </Link>
                      <Button
                        loading={busyId === project.id}
                        onClick={() => void changeStatus(project)}
                        variant="secondary"
                      >
                        {project.status === 'ACTIVE' ? 'Arquivar' : 'Reativar'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
