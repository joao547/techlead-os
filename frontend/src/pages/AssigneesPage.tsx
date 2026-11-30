import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import {
  ASSIGNEE_STATUS_FILTERS,
  readStatusFilter,
  withStatusFilter,
} from '../catalogs/statusFilter';
import { useCatalogList } from '../catalogs/useCatalogList';
import { Alert, Button, PageHeading, Select, StatusBadge, Timestamp } from '../components/ui';
import { apiRequest } from '../lib/api';
import { errorMessage, isUnauthorized } from '../lib/errors';
import type { Assignee, EntityId, InactivationWarning } from '../types/api';

interface AssigneesLocationState {
  notice?: string;
}

export function AssigneesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = readStatusFilter(searchParams, ASSIGNEE_STATUS_FILTERS);
  const { items, loading, error, reload } = useCatalogList<Assignee>('assignees', statusFilter);
  const { expireSession } = useAuth();
  const location = useLocation();
  const routeNotice = (location.state as AssigneesLocationState | null)?.notice;
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [warning, setWarning] = useState<InactivationWarning | null>(null);
  const [busyId, setBusyId] = useState<EntityId | null>(null);

  function changeStatusFilter(value: string) {
    setSearchParams((current) => withStatusFilter(current, value), {
      state: location.state,
    });
  }

  async function changeStatus(assignee: Assignee) {
    setActionError(null);
    setActionNotice(null);
    setWarning(null);
    setBusyId(assignee.id);

    const inactivating = assignee.status === 'ACTIVE';
    const path = inactivating ? 'inactivate' : 'reactivate';

    try {
      const updated = await apiRequest<Assignee>(`/assignees/${assignee.id}/${path}`, {
        method: 'POST',
      });
      reload();
      setWarning(inactivating ? (updated.warning ?? null) : null);
      setActionNotice(
        inactivating
          ? `Responsável "${updated.name}" inativado.`
          : `Responsável "${updated.name}" reativado.`,
      );
    } catch (cause) {
      if (isUnauthorized(cause)) {
        expireSession(`${location.pathname}${location.search}`);
        return;
      }
      setActionError(errorMessage(cause, 'Não foi possível alterar o status do responsável.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeading
        description="Cadastre, edite e inative responsáveis sem perder as associações antigas."
      >
        Responsáveis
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

      {warning ? (
        <div className="mb-4">
          <Alert role="status" tone="warning" title="Atenção: pendências associadas">
            <p>{warning.message}</p>
            <p>{warning.count} entrega(s) pendente(s) como responsável principal.</p>
            <p className="text-xs">Código: {warning.code}</p>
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
          <label className="field-label" htmlFor="assignee-status-filter">
            Filtrar por status
          </label>
          <Select
            id="assignee-status-filter"
            onChange={(event) => changeStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option value="">Todos</option>
            <option value="ACTIVE">Ativo</option>
            <option value="INACTIVE">Inativo</option>
          </Select>
        </div>
        <Link
          className="inline-flex items-center justify-center rounded-md border border-ink bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-rail sm:self-end"
          to="/assignees/new"
        >
          Novo responsável
        </Link>
      </section>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-muted" role="status">
          <span aria-hidden="true">◌</span>
          Carregando responsáveis…
        </p>
      ) : null}

      {error ? (
        <Alert role="alert" title="Não foi possível carregar os responsáveis">
          <p>{error}</p>
          <Button className="mt-2" onClick={reload} variant="secondary">
            Tentar novamente
          </Button>
        </Alert>
      ) : null}

      {!loading && !error && items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-panel px-6 py-12 text-center">
          <p className="font-semibold">Nenhum responsável encontrado para este filtro.</p>
          <p className="mt-1 text-sm text-muted">Ajuste o filtro ou cadastre um novo responsável.</p>
          <Link
            className="mt-4 inline-block text-sm font-semibold text-signal underline"
            to="/assignees/new"
          >
            Cadastrar responsável
          </Link>
        </div>
      ) : null}

      {!loading && !error && items.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-line bg-panel shadow-panel">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <caption className="sr-only">Responsáveis cadastrados</caption>
            <thead className="border-b border-line bg-canvas text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold" scope="col">Nome</th>
                <th className="px-4 py-3 font-semibold" scope="col">E-mail</th>
                <th className="px-4 py-3 font-semibold" scope="col">Status</th>
                <th className="px-4 py-3 font-semibold" scope="col">Cadastro</th>
                <th className="px-4 py-3 font-semibold" scope="col">Atualização</th>
                <th className="px-4 py-3 font-semibold" scope="col">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((assignee) => (
                <tr key={String(assignee.id)}>
                  <td className="px-4 py-4 font-semibold">{assignee.name}</td>
                  <td className="px-4 py-4 text-muted">{assignee.email ?? '—'}</td>
                  <td className="px-4 py-4"><StatusBadge status={assignee.status} /></td>
                  <td className="px-4 py-4"><Timestamp value={assignee.createdAt} /></td>
                  <td className="px-4 py-4"><Timestamp value={assignee.updatedAt} /></td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        className="text-sm font-semibold text-ink underline"
                        to={`/assignees/${assignee.id}/edit`}
                      >
                        Editar
                      </Link>
                      <Button
                        loading={busyId === assignee.id}
                        onClick={() => void changeStatus(assignee)}
                        variant="secondary"
                      >
                        {assignee.status === 'ACTIVE' ? 'Inativar' : 'Reativar'}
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
