import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { jsonResponse, renderApp, stubFetch } from '../test/helpers';
import type { Assignee, Project } from '../types/api';

const CREATED_AT = '2026-11-29T14:35:12-03:00';
const UPDATED_AT = '2026-11-29T16:10:00-03:00';

const activeProject: Project = {
  id: 1,
  name: 'Projeto ativo',
  status: 'ACTIVE',
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const archivedProject: Project = {
  id: 2,
  name: 'Projeto arquivado',
  status: 'ARCHIVED',
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
};

const activeAssignee: Assignee = {
  id: 7,
  name: 'Ana Responsável',
  status: 'ACTIVE',
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const inactiveAssignee: Assignee = {
  ...activeAssignee,
  id: 8,
  name: 'Bruno Inativo',
  status: 'INACTIVE',
  updatedAt: UPDATED_AT,
};

function expectFormattedTimestamp(iso: string) {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
  const time = screen.getAllByText(formatted)[0];

  expect(screen.queryByText(iso)).toBeNull();
  expect(formatted).toMatch(/^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}$/);
  expect(time.tagName).toBe('TIME');
  expect(time.getAttribute('datetime')).toBe(iso);
}

function authenticatedFetch(handler: (url: string, init?: RequestInit) => Promise<Response>) {
  return stubFetch(async (input, init) => {
    const url = String(input);
    if (url === '/api/auth/me') {
      return jsonResponse({ username: 'techlead' });
    }
    return handler(url, init);
  });
}

it('exibe o warning de inativação com texto e ícone', async () => {
  let listCalls = 0;
  authenticatedFetch(async (url) => {
    if (url === '/api/assignees') {
      listCalls += 1;
      return jsonResponse(listCalls === 1 ? [activeAssignee] : [inactiveAssignee]);
    }
    if (url === '/api/assignees/7/inactivate') {
      return jsonResponse({
        ...inactiveAssignee,
        warning: {
          code: 'PENDING_WORK',
          message: 'Este responsável é principal em entregas pendentes.',
          count: 2,
        },
      });
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/assignees');
  fireEvent.click(await screen.findByRole('button', { name: 'Inativar' }));

  const message = await screen.findByText(
    'Este responsável é principal em entregas pendentes.',
  );
  const alert = message.closest('[role="status"]');
  expect(alert).not.toBeNull();
  expect(alert?.querySelector('[aria-hidden="true"]')).not.toBeNull();
  expect(
    screen.getByText('2 entrega(s) pendente(s) como responsável principal.'),
  ).toBeTruthy();
  expect(screen.getByText('Código: PENDING_WORK')).toBeTruthy();
});

it('exibe a mensagem clara de conflito 409 ao arquivar projeto com pendências', async () => {
  const conflictMessage =
    'Não é possível arquivar este projeto: existem entregas pendentes.';
  authenticatedFetch(async (url) => {
    if (url === '/api/projects') {
      return jsonResponse([activeProject]);
    }
    if (url === '/api/projects/1/archive') {
      return jsonResponse({ message: conflictMessage }, 409);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/projects');
  fireEvent.click(await screen.findByRole('button', { name: 'Arquivar' }));

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain(conflictMessage);
});

it('reativa projeto arquivado mantendo os registros existentes', async () => {
  let listCalls = 0;
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/projects') {
      listCalls += 1;
      return jsonResponse(listCalls === 1 ? [archivedProject] : [activeProject]);
    }
    if (url === '/api/projects/2/reactivate') {
      return jsonResponse(activeProject);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/projects');
  fireEvent.click(await screen.findByRole('button', { name: 'Reativar' }));

  expect(
    await screen.findByText('Projeto "Projeto ativo" reativado.'),
  ).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/projects/2/reactivate',
    expect.objectContaining({ method: 'POST' }),
  );
  expect(screen.getByText('Projeto ativo')).toBeTruthy();
});

it('reativa responsável inativo mantendo as associações antigas', async () => {
  let listCalls = 0;
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/assignees') {
      listCalls += 1;
      return jsonResponse(listCalls === 1 ? [inactiveAssignee] : [activeAssignee]);
    }
    if (url === '/api/assignees/8/reactivate') {
      return jsonResponse(activeAssignee);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/assignees');
  fireEvent.click(await screen.findByRole('button', { name: 'Reativar' }));

  expect(await screen.findByText('Responsável "Ana Responsável" reativado.')).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/assignees/8/reactivate',
    expect.objectContaining({ method: 'POST' }),
  );
});

it('mapeia fieldErrors por campo com aria-invalid e aria-describedby', async () => {
  authenticatedFetch(async (url) => {
    if (url === '/api/projects') {
      return jsonResponse(
        {
          message: 'Revise os campos informados.',
          fieldErrors: {
            name: 'Informe o nome do projeto.',
            gitlabUrl: 'Informe uma URL http(s) válida.',
          },
        },
        400,
      );
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/projects/new');
  const nameInput = await screen.findByLabelText('Nome');
  fireEvent.change(nameInput, { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar projeto' }));

  const nameError = await screen.findByText('Informe o nome do projeto.');
  const urlError = await screen.findByText('Informe uma URL http(s) válida.');

  expect(nameError.getAttribute('role')).toBe('alert');
  expect(nameError.id).toBe('name-error');
  expect(nameInput.getAttribute('aria-invalid')).toBe('true');
  expect(nameInput.getAttribute('aria-describedby')).toBe('name-error');

  const urlInput = screen.getByLabelText('Link do GitLab');
  expect(urlError.id).toBe('gitlabUrl-error');
  expect(urlInput.getAttribute('aria-invalid')).toBe('true');
  expect(urlInput.getAttribute('aria-describedby')).toBe('gitlabUrl-error');
  await waitFor(() => {
    expect(document.activeElement).toBe(nameInput);
  });
});

it('sincroniza o filtro de projetos com a URL e formata timestamps em pt-BR', async () => {
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/projects') {
      return jsonResponse([activeProject, archivedProject]);
    }
    if (url === '/api/projects?status=ACTIVE') {
      return jsonResponse([activeProject]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/projects');

  expect(await screen.findByText('Projeto ativo')).toBeTruthy();
  expect(screen.getByText('Projeto arquivado')).toBeTruthy();
  expectFormattedTimestamp(CREATED_AT);
  expectFormattedTimestamp(UPDATED_AT);

  const filter = screen.getByLabelText('Filtrar por status') as HTMLSelectElement;
  fireEvent.change(filter, { target: { value: 'ACTIVE' } });

  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/projects?status=ACTIVE');
  });
  expect(filter.value).toBe('ACTIVE');
  await waitFor(() => {
    expect(
      fetchMock.mock.calls.some(
        ([input]) => String(input) === '/api/projects?status=ACTIVE',
      ),
    ).toBe(true);
  });
  await waitFor(() => {
    expect(screen.queryByText('Projeto arquivado')).toBeNull();
  });

  fireEvent.change(filter, { target: { value: '' } });
  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/projects');
  });
  await waitFor(() => {
    expect(screen.getByText('Projeto arquivado')).toBeTruthy();
  });
});

it('sincroniza o filtro de responsáveis com a URL', async () => {
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/assignees') {
      return jsonResponse([activeAssignee, inactiveAssignee]);
    }
    if (url === '/api/assignees?status=INACTIVE') {
      return jsonResponse([inactiveAssignee]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/assignees');

  expect(await screen.findByText('Ana Responsável')).toBeTruthy();
  expect(screen.getByText('Bruno Inativo')).toBeTruthy();
  expectFormattedTimestamp(UPDATED_AT);

  const filter = screen.getByLabelText('Filtrar por status') as HTMLSelectElement;
  fireEvent.change(filter, { target: { value: 'INACTIVE' } });

  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/assignees?status=INACTIVE');
  });
  expect(filter.value).toBe('INACTIVE');
  await waitFor(() => {
    expect(
      fetchMock.mock.calls.some(
        ([input]) => String(input) === '/api/assignees?status=INACTIVE',
      ),
    ).toBe(true);
  });

  await waitFor(() => {
    expect(screen.queryByText('Ana Responsável')).toBeNull();
  });
  expect(screen.getByText('Bruno Inativo')).toBeTruthy();
});

it('restaura o filtro de projetos a partir da query string', async () => {
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/projects?status=ACTIVE') {
      return jsonResponse([activeProject]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/projects?status=ACTIVE');

  expect(await screen.findByText('Projeto ativo')).toBeTruthy();
  expect(
    (screen.getByLabelText('Filtrar por status') as HTMLSelectElement).value,
  ).toBe('ACTIVE');
  expect(getByTestId('location').textContent).toBe('/projects?status=ACTIVE');
  expect(
    fetchMock.mock.calls.some(([input]) => String(input) === '/api/projects'),
  ).toBe(false);
});

it('ignora status desconhecido na query string', async () => {
  const fetchMock = authenticatedFetch(async (url) => {
    if (url === '/api/projects') {
      return jsonResponse([activeProject]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/projects?status=BOGUS');

  expect(await screen.findByText('Projeto ativo')).toBeTruthy();
  expect(
    (screen.getByLabelText('Filtrar por status') as HTMLSelectElement).value,
  ).toBe('');
  expect(
    fetchMock.mock.calls.some(
      ([input]) => String(input) === '/api/projects?status=BOGUS',
    ),
  ).toBe(false);
});

it('move o foco para o primeiro campo inválido no formulário de responsável', async () => {
  authenticatedFetch(async (url) => {
    if (url === '/api/assignees') {
      return jsonResponse(
        {
          message: 'Revise os campos informados.',
          fieldErrors: {
            email: 'Informe um e-mail válido.',
            name: 'Informe o nome do responsável.',
          },
        },
        400,
      );
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  renderApp('/assignees/new');
  const nameInput = await screen.findByLabelText('Nome');
  fireEvent.change(nameInput, { target: { value: '   ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar responsável' }));

  expect(await screen.findByText('Informe o nome do responsável.')).toBeTruthy();
  expect(screen.getByText('Informe um e-mail válido.')).toBeTruthy();
  await waitFor(() => {
    expect(document.activeElement).toBe(nameInput);
  });
});
