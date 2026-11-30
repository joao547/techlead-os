# TechLead OS — frontend

Frontend da E1 (acesso e catálogos), implementado com React + TypeScript + Vite e Tailwind CSS. Consome exclusivamente o contrato aprovado em `docs/08-contrato-api-e1.md`: `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/projects` e `/api/assignees`.

## Requisitos locais

- Node.js 18+ e npm.

## Comandos

```bash
cd frontend
npm install
npm test -- --run
npm run build
```

O build gera `frontend/dist/`.

## Artefato único

Este projeto não escreve em `backend/`. Na montagem do artefato único (decisão 14), copie **todo o conteúdo** de `frontend/dist/` para `backend/src/main/resources/static/` antes do empacotamento Spring Boot:

```bash
cp -R frontend/dist/. backend/src/main/resources/static/
```

O Spring Boot serve o `index.html` e os demais arquivos estáticos na mesma origem da API.

## Sessão e segurança

- A sessão é mantida somente pelo cookie `HttpOnly` do navegador. Nenhum token, username ou senha é gravado em `localStorage` ou `sessionStorage`.
- Todas as chamadas usam `credentials: 'same-origin'`; o estado do usuário existe apenas em memória.
- Não há CSRF nesta versão (decisão 19): sem `/api/csrf`, sem cookie `XSRF-TOKEN` e sem header `X-XSRF-TOKEN`.
- Após `401` em requisição autenticada, o estado em memória é limpo, o usuário volta a `/login` com aviso e não há renovação automática de sessão.

## Ambiente de desenvolvimento

O Vite faz proxy de `/api` para `http://localhost:8080`. Se o backend estiver em outra porta, ajuste `server.proxy` em `vite.config.ts`.

## Estrutura resumida

- `src/auth/`: contexto de sessão e gate de rotas protegidas.
- `src/catalogs/`: carregamento de listagens com filtro de status.
- `src/components/`: componentes locais estilo shadcn/ui e layout.
- `src/pages/`: Login, projetos, responsáveis e formulários.
- `src/lib/`: cliente HTTP e utilitários de acessibilidade/erro.
- `src/test/`: helpers e testes Vitest + Testing Library.
