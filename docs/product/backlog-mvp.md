# Backlog — MVP (aprovado)

## Convenções
- **Prioridade**: P0 (essencial), P1 (importante), P2 (melhoria futura).
- **Status inicial**: `todo`.
- Este backlog cobre documentação e planejamento do MVP; implementação só inicia por tarefa aprovada.

## P0 — MVP (escopo aprovado)

> **Atualização (28/12/2026):** times e seletor global foram incorporados ao MVP via **FEAT-004** (mudança de escopo aprovada; ver `docs/product/tasks/FEAT-004-seletor-time-global.md`). Cada membro pode ter 0 ou 1 time; “Todos os times” preserva a visão geral e os cadastros administrativos permanecem globais.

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
