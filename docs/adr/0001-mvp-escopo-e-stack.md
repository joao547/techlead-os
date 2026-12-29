# ADR 0001 — Escopo do MVP e Stack Inicial

- **Status:** Aceito
- **Data:** 2026-12-05
- **Decisores:** Usuário (solicitante) + agente (registro)

## Contexto
Foi solicitado um sistema para ajudar na gestão de time e atividades de liderança técnica. O repositório não possuía documentação de produto/stack registrada e o `AGENTS.md` exige aprovação de escopo e stack antes de implementação.

As necessidades aprovadas para o MVP incluem cadastro de pessoas, folgas/férias, atividades com observações e alerta de conflito de agenda ao atribuir responsável.

## Decisão

### Escopo MVP aprovado
- Gestão pessoal com acesso por múltiplos usuários e perfis **Tech Lead** e **Desenvolvedor**.
- Cadastro de pessoas (nome, função, status).
- Cadastro de indisponibilidades (folgas/férias) por dias isolados/períodos manuais (sem recorrência).
- Cadastro de atividades com **1 responsável** (MVP), datas, status e observações.
- Alerta de conflito de indisponibilidade ao atribuir responsável:
  - **não bloqueante** (apenas aviso);
  - conflito direto por sobreposição;
  - risco próximo com limite **configurável** (padrão inicial 3 dias).
- Listagem/filtros básicos de atividades.

### Fora do MVP (melhorias futuras)
- Múltiplos responsáveis por atividade.
- Cadastro de projetos para agrupar atividades.
- Subtarefas, recorrência, notificações externas e automações avançadas.

### Stack aprovada
- **Frontend/Fullstack:** React + Next.js
- **Banco de dados:** PostgreSQL
- **Deploy alvo:** Vercel

## Consequências

### Positivas
- MVP simples e rápido de validar.
- Stack alinhada ao deploy na Vercel.
- Regras críticas de conflito ficam explícitas desde o início.

### Trade-offs / Limitações
- Sem múltiplos responsáveis e sem projetos no MVP (menos flexibilidade inicial).
- A autenticação/perfis adicionam complexidade mínima necessária, mas ainda dentro do MVP por causa do acesso multiusuário.
- Regras de recorrência e notificações ficam para depois.

## Próximos passos (após esta documentação)
1. Definir modelagem de dados e migrations (PostgreSQL).
2. Definir estratégia de autenticação/autorização simples para os perfis.
3. Implementar por tarefas pequenas (P0), com testes das regras de conflito.

## Atualização (28/12/2026)

A decisão original acima permanece registrada sem alteração. A **FEAT-004** foi aprovada como mudança de escopo e incorporou ao MVP a entidade **Time** (`ACTIVE`/`INACTIVE`, nome único case-insensitive, 1 time por membro) e o **seletor global de time** (filtro de visualização nas telas operacionais; “Todos os times” preserva a visão geral; cadastros administrativos permanecem globais). Detalhes em `docs/product/tasks/FEAT-004-seletor-time-global.md`.

Permanecem fora do MVP: projetos, subtarefas, recorrência, múltiplos responsáveis e notificações.

## Atualização (29/12/2026)

A decisão original permanece registrada sem alteração. A **FEAT-005** foi aprovada como mudança de escopo e incorporou ao MVP a aba/entidade de **Anotações** (pessoais e públicas): cada usuário autenticado cria/edita/exclui apenas as próprias anotações, com título opcional derivado do conteúdo quando vazio; anotações marcadas como públicas são legíveis por todos os usuários autenticados, mas editáveis/excluíveis somente pelo autor; a aba não é filtrada pelo seletor de time. Detalhes em `docs/product/tasks/FEAT-005-anotacoes.md`.
