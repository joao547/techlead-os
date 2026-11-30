import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button } from './ui';

const NAV_LINKS = [
  { to: '/projects', label: 'Projetos', icon: '▤' },
  { to: '/assignees', label: 'Responsáveis', icon: '◉' },
];

export function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    setLogoutError(null);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Não foi possível encerrar a sessão no servidor. Tente novamente.');
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-panel focus:px-3 focus:py-2 focus:text-sm focus:font-semibold"
        href="#conteudo"
      >
        Ir para o conteúdo
      </a>

      <aside className="flex flex-col bg-rail px-5 py-6 text-white">
        <div>
          <p className="font-display text-xl font-semibold tracking-tight">
            TechLead <span className="text-signal">OS</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">Painel pessoal de entregas</p>
        </div>

        <nav aria-label="Navegação principal" className="mt-8 flex gap-2 lg:block lg:space-y-1">
          {NAV_LINKS.map((link) => (
            <NavLink
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-white/15 text-white' : 'text-slate-200 hover:bg-white/10'
                }`
              }
              key={link.to}
              to={link.to}
            >
              <span aria-hidden="true">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-8 border-t border-white/15 pt-4 lg:mt-auto">
          <p className="text-xs text-slate-300">Conectado como</p>
          <p className="mb-3 text-sm font-semibold">{user?.username}</p>
          <Button onClick={() => void handleLogout()} variant="ghost">
            Sair
          </Button>
        </div>
      </aside>

      <div className="min-w-0">
        {logoutError ? (
          <div className="px-6 pt-6">
            <Alert role="alert" title="Logout não concluído">
              {logoutError}
            </Alert>
          </div>
        ) : null}
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8" id="conteudo">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
