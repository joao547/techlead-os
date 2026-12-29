# Backlog — MVP (aprovado)

## Convenções
- **Prioridade**: P0 (essencial), P1 (importante), P2 (melhoria futura).
- **Status inicial**: `todo`.
- Este backlog cobre documentação e planejamento do MVP; implementação só inicia por tarefa aprovada.

## P0 — MVP (escopo aprovado)

> **Atualização (28/12/2026):** times e seletor global foram incorporados ao MVP via **FEAT-004** (mudança de escopo aprovada; ver `docs/product/tasks/FEAT-004-seletor-time-global.md`). Cada membro pode ter 0 ou 1 time; “Todos os times” preserva a visão geral e os cadastros administrativos permanecem globais.
> **Atualização (29/12/2026):** anotações pessoais e públicas foram incorporadas ao MVP via **FEAT-005** (mudança de escopo aprovada; ver `docs/product/tasks/FEAT-005-anotacoes.md`).

### BL-001 — Base de documentação do produto
- **Status:** done (nesta entrega de documentação)
- **Descrição:** Registrar visão do produto, regras de negócio e critérios de aceite do MVP.
- **Critérios de aceite:**
  - Documentos criados em `docs/product/`.
  - Escopo aprovado refletido (perfis, aviso não bloqueante, 1 responsável, sem projetos).

### BL-002 — Modelagem de domínio e banco (PostgreSQL)
- **Status:** done (fundação implementada)
- **Descrição:** Definir modelo de dados para membros do time, indisponibilidades, atividades, usuários/perfis e configuração de alerta.
- **Critérios de aceite:**
  - Esquema com relacionamentos e constraints (datas válidas, FK, enums/status).
  - Suporte a 1 responsável por atividade no MVP.
  - Estratégia de migrations definida.

### BL-003 — Autenticação e perfis (Tech Lead / Desenvolvedor)
- **Status:** done (fundação implementada)
- **Descrição:** Implementar acesso com perfis e controle básico de permissões.
- **Critérios de aceite:**
  - Perfis Tech Lead e Desenvolvedor.
  - Rotas/ações protegidas conforme perfil.
  - Testes de autorização para cenários permitidos/negados.

### BL-004 — Cadastro de membros do time (Time e férias)
- **Status:** done (MVP inicial implementado)
- **Descrição:** CRUD básico de membros (nome, função, status) no padrão "Time e férias".
- **Critérios de aceite:**
  - Criar, listar e editar membro.
  - Validação de campos obrigatórios.
  - Testes de validação e persistência.

### BL-005 — Cadastro de indisponibilidades (Time e férias)
- **Status:** done (MVP inicial implementado)
- **Descrição:** CRUD de folgas/férias por membro (dias isolados/períodos).
- **Critérios de aceite:**
  - Criar, listar e editar indisponibilidades.
  - Validação de período (início <= fim).
  - Testes de regra de período.

### BL-006 — Cadastro de atividades (Quadro de atividades)
- **Status:** done (MVP inicial implementado)
- **Descrição:** CRUD de atividades com 1 responsável, datas, status e observações.
- **Critérios de aceite:**
  - Criar, listar e editar atividade.
  - Validação de período e campos obrigatórios.
  - Testes de validação e persistência.

### BL-007 — Motor de validação de conflitos de agenda
- **Status:** done (motor + testes implementados; integrado na UI)
- **Descrição:** Implementar regra de conflito direto e risco próximo (configurável), sem bloqueio.
- **Critérios de aceite:**
  - Detecta sobreposição de períodos.
  - Detecta risco quando atividade termina até `N` dias antes da indisponibilidade.
  - Retorna mensagens claras para UI.
  - Testes unitários cobrindo cenários limite.

### BL-008 — UI de aviso no cadastro/edição de atividade
- **Status:** done (MVP inicial implementado)
- **Descrição:** Exibir alertas de conflito/risco no fluxo de atribuição de responsável.
- **Critérios de aceite:**
  - Aviso não bloqueante com opção de salvar mesmo assim.
  - Exibe detalhes do conflito (pessoa, período, tipo).
  - Teste de integração/UI do fluxo.

### BL-009 — Configuração do limite de risco (N dias)
- **Status:** done (MVP inicial implementado)
- **Descrição:** Permitir configurar o número de dias para alerta de proximidade com férias/folgas.
- **Critérios de aceite:**
  - Configuração persistida.
  - Valor padrão 3.
  - Validação de inteiro >= 0.
  - Teste de leitura/atualização da configuração.

### BL-010 — Quadro/filtros de atividades
- **Status:** done (MVP inicial implementado)
- **Descrição:** Tela de quadro de atividades (padrão design) com filtros por pessoa, status e período.
- **Critérios de aceite:**
  - Filtros funcionam de forma combinada.
  - Exibição clara de responsável e prazo.
  - Teste de integração para filtros principais.

### BL-011 — Times e seletor global (FEAT-004)
- **Status:** done (código; aceite manual/QA visual pendente)
- **Descrição:** Entidade `Time` (`ACTIVE`/`INACTIVE`, nome único case-insensitive), vínculo de 0 ou 1 time por membro e seletor global de contexto nas telas operacionais, preservando “Todos os times” e cadastros administrativos globais.
- **Critérios de aceite:**
  - Cadastro/edição de times restrito a `TECH_LEAD`; nome único case-insensitive e validação de vínculo a time ativo.
  - Seletor filtra Dashboard, Quadro, Time e férias, Indisponibilidades e Daily; `teamId` preservado na navegação e pós-save, com reset de filtros ao trocar de time.
  - Privacidade do `DEVELOPER` (somente leitura, próprios dados) preservada; aviso de escopo global no Admin.
  - Migrations `20261210232542_add_teams` e `20261227232946_team_name_unique` aplicadas no banco local de desenvolvimento/teste; test/build/typecheck e reviews executados.

### BL-012 — Aba de Anotações (FEAT-005)
- **Status:** done (código; smoke manual/QA visual concluído em 29/12/2026)
- **Descrição:** Aba **Anotações** com entidade `Note` (autor, título opcional, conteúdo, flag pública) para anotações pessoais de cada usuário autenticado, com opção de torná-las públicas para leitura por todos os usuários autenticados; edição/exclusão restritas ao autor.
- **Critérios de aceite:**
   - Navegação desktop e mobile inclui a aba para `TECH_LEAD` e `DEVELOPER`; filtro `Minhas` (padrão) / `Públicas` com autor exibido nas públicas e ordenação por `updatedAt` desc.
   - Conteúdo obrigatório (trim, máx. 10.000 chars); título opcional (trim, máx. 120 chars, vazio → `null`), com título efetivo derivado do conteúdo normalizado e truncado em até 60 caracteres com `"…"`.
   - Privada só para o autor; pública legível por todos os autenticados, editável/excluível apenas pelo autor (terceiros recebem `404`/erro sem vazar existência); autor sempre da sessão.
   - Alternar pública/privada na edição; exclusão com confirmação; estados vazios distintos.
   - `DEVELOPER` gerencia apenas as próprias anotações e lê públicas; seletor de time não filtra anotações.
   - Validação de sessão/autoria/inputs no servidor (incluindo UUID de `noteId`); `npm run test` (24 arquivos passed; 169 passed | 5 skipped — persistência/read-scope exigem `DATABASE_URL` no runner), `npx tsc --noEmit` (exit 0) e `npm run build` (passou; `/notes`, `/notes/new` e `/notes/[id]/edit` geradas como dinâmicas).
   - Migration `prisma/migrations/20261229043832_add_notes/migration.sql` aplicada no banco apontado pelo `DATABASE_URL` local (`.env` → Neon); `npx prisma migrate status`: "Database schema is up to date!". Efeito colateral: `DROP DEFAULT` em `daily_entries.updated_at` e `teams.updated_at` (drift fix vs `@updatedAt`, mesmo padrão de `20261205182051_`); inserts SQL manuais que omitam `updated_at` nessas duas tabelas falharão em ambientes futuros. Revisão de código aprovada sem P0/P1 (P2-1 corrigido).
   - Smoke manual / QA no navegador (29/12/2026) **sem defeitos**: build de produção (`npm run start` em `http://localhost:3000`), sessões reais de `TECH_LEAD` e `DEVELOPER` temporário; verificados navegação desktop/mobile, seletor de time sem filtrar anotações, estados vazios, validação de conteúdo, título derivado (60 caracteres com `"…"`), conteúdo completo com quebras de linha, filtro "Públicas" com autor e badge "Sua anotação", exclusão com confirmação, permissões/404 para terceiros e redirect `/login` sem sessão. Dados temporários removidos (banco de volta ao seed: 1 usuário `TECH_LEAD`, 0 anotações); limitação: automação de navegador, sem inspeção visual pixel-a-pixel em dispositivos físicos. Detalhes em `docs/product/tasks/FEAT-005-anotacoes.md`.
   - **Pendências:** aplicação da migration em staging/produção e commit/push (somente com autorização); 5 testes de persistência/read-scope seguem `skipped` por exigirem `DATABASE_URL` no runner.

## P1 — Melhorias pós-MVP (próxima onda)

### BL-101 — Múltiplos responsáveis por atividade
- **Status:** backlog (futuro)
- **Descrição:** Permitir mais de um responsável por atividade.
- **Observação:** melhoria futura aprovada para reduzir complexidade inicial.

### BL-102 — Cadastro de projetos (agrupamento de atividades)
- **Status:** backlog (futuro)
- **Descrição:** Permitir cadastrar projetos e vincular atividades a projetos.
- **Observação:** melhoria futura aprovada.

## P2 — Melhorias futuras (ideias registradas)
- BL-201 — Subtarefas/checklists em atividades.
- BL-202 — Folgas recorrentes.
- BL-203 — Notificações (e-mail/Slack/Teams).
- BL-204 — Visão de calendário/linha do tempo avançada.
- BL-205 — Métricas simples (carga por pessoa, atrasos).
