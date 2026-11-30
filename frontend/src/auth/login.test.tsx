import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { jsonResponse, renderApp, stubFetch } from '../test/helpers';

function fillAndSubmit(username: string, password: string) {
  fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: username } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: /^entrar$/i }));
}

it('autentica, retoma a rota solicitada e não grava credenciais no navegador', async () => {
  const fetchMock = stubFetch(async (input) => {
    const url = String(input);
    if (url === '/api/auth/me') {
      return jsonResponse({ message: 'Sem sessão.' }, 401);
    }
    if (url === '/api/auth/login') {
      return jsonResponse({ username: 'techlead' });
    }
    if (url === '/api/projects?status=ACTIVE') {
      return jsonResponse([]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });
  const storageSetItem = vi.spyOn(Storage.prototype, 'setItem');

  const { getByTestId } = renderApp('/projects?status=ACTIVE');
  const usernameInput = await screen.findByLabelText('Usuário');
  expect(document.activeElement).toBe(usernameInput);

  fillAndSubmit('techlead', 'segredo');

  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/projects?status=ACTIVE');
  });

  const heading = await screen.findByRole('heading', { level: 1, name: /projetos/i });
  await waitFor(() => {
    expect(document.activeElement).toBe(heading);
  });
  expect(
    (screen.getByLabelText('Filtrar por status') as HTMLSelectElement).value,
  ).toBe('ACTIVE');
  expect(
    fetchMock.mock.calls.some(
      ([input]) => String(input) === '/api/projects?status=ACTIVE',
    ),
  ).toBe(true);

  const loginCall = fetchMock.mock.calls.find(
    ([input]) => String(input) === '/api/auth/login',
  );
  expect(loginCall).toBeTruthy();
  expect(loginCall?.[1]).toMatchObject({
    method: 'POST',
    credentials: 'same-origin',
  });

  const headers = loginCall?.[1]?.headers as Record<string, string>;
  expect(headers['Content-Type']).toBe('application/json');
  expect(headers['X-XSRF-TOKEN']).toBeUndefined();
  expect(JSON.stringify(loginCall?.[1])).not.toContain('XSRF-TOKEN');
  expect(storageSetItem).not.toHaveBeenCalled();
});

it('exibe mensagem genérica em credenciais inválidas, sem erro por campo', async () => {
  stubFetch(async (input) => {
    const url = String(input);
    if (url === '/api/auth/login') {
      return jsonResponse({ message: 'Usuário ou senha inválidos.' }, 401);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/login');
  await screen.findByLabelText('Usuário');

  fillAndSubmit('techlead', 'errada');

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain('Usuário ou senha inválidos.');
  expect(alert.textContent).not.toMatch(/campo/i);
  expect(screen.getByLabelText('Usuário').getAttribute('aria-invalid')).toBeNull();
  expect(screen.getByLabelText('Senha').getAttribute('aria-invalid')).toBeNull();
  expect(getByTestId('location').textContent).toBe('/login');
});

it('encerra a sessão por POST /api/auth/logout', async () => {
  const fetchMock = stubFetch(async (input) => {
    const url = String(input);
    if (url === '/api/auth/me') {
      return jsonResponse({ username: 'techlead' });
    }
    if (url === '/api/logout') {
      throw new Error('Rota de logout inválida.');
    }
    if (url === '/api/auth/logout') {
      return jsonResponse(null, 204);
    }
    if (url === '/api/projects') {
      return jsonResponse([]);
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/projects');
  fireEvent.click(await screen.findByRole('button', { name: 'Sair' }));

  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/login');
  });
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/auth/logout',
    expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
  );
});

it('limpa a sessão, avisa o 401, preserva o filtro na retomada e não renova automaticamente', async () => {
  let meCalls = 0;
  let listCalls = 0;
  const fetchMock = stubFetch(async (input) => {
    const url = String(input);
    if (url === '/api/auth/me') {
      meCalls += 1;
      return jsonResponse({ username: 'techlead' });
    }
    if (url === '/api/projects?status=ACTIVE') {
      listCalls += 1;
      return listCalls === 1
        ? jsonResponse({ message: 'Sessão expirada.' }, 401)
        : jsonResponse([]);
    }
    if (url === '/api/auth/login') {
      return jsonResponse({ username: 'techlead' });
    }
    throw new Error(`Fetch inesperado: ${url}`);
  });

  const { getByTestId } = renderApp('/projects?status=ACTIVE');

  const notice = await screen.findByText('Sua sessão expirou. Entre novamente para continuar.');
  expect(notice.closest('[role="status"]')).not.toBeNull();
  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/login');
  });

  expect(meCalls).toBe(1);
  expect(
    fetchMock.mock.calls.some(([input]) => String(input) === '/api/auth/login'),
  ).toBe(false);

  fillAndSubmit('techlead', 'segredo');

  await waitFor(() => {
    expect(getByTestId('location').textContent).toBe('/projects?status=ACTIVE');
  });
  expect(
    (screen.getByLabelText('Filtrar por status') as HTMLSelectElement).value,
  ).toBe('ACTIVE');
  expect(listCalls).toBeGreaterThanOrEqual(2);
});
