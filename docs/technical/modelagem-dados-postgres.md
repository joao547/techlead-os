# Modelagem de Dados (PostgreSQL) — MVP

## Objetivo
Definir o modelo de dados mínimo para suportar o MVP aprovado: pessoas do time, indisponibilidades (folgas/férias), atividades, usuários/perfis e configuração do alerta de risco.

## Princípios
- Modelo simples, normalizado o suficiente para o MVP.
- Regras de integridade no banco (FKs, checks, enums) quando possível.
- Datas de negócio em `DATE` (sem timezone) para evitar ambiguidades de dia.
- Auditoria mínima com `created_at` / `updated_at` (`TIMESTAMPTZ`).

## Entidades

### 1) `users` (acesso ao sistema)
Representa contas que acessam o sistema.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | não | default `gen_random_uuid()` |
| name | TEXT | não | nome de exibição |
| email | CITEXT/TEXT | não | único (case-insensitive) |
| password_hash | TEXT | não | hash seguro (nunca senha em texto puro) |
| role | TEXT/ENUM | não | `TECH_LEAD` ou `DEVELOPER` |
| is_active | BOOLEAN | não | default `true` |
| created_at | TIMESTAMPTZ | não | default `now()` |
| updated_at | TIMESTAMPTZ | não | default `now()` |

**Índices/constraints**
- `uq_users_email` (único).
- Check de `role`.

### 2) `team_members` (pessoas do time)
Representa pessoas gerenciadas no domínio (podem ou não ter login).

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | não | |
| name | TEXT | não | obrigatório |
| role_title | TEXT | não | função/cargo (ex.: "Desenvolvedor", "QA") |
| status | TEXT/ENUM | não | `ACTIVE` ou `INACTIVE` |
| user_id | UUID (FK `users.id`) | sim | opcional, vínculo com conta de acesso |
| created_at | TIMESTAMPTZ | não | default `now()` |
| updated_at | TIMESTAMPTZ | não | default `now()` |

**Índices/constraints**
- `uq_team_members_user_id` (único quando não nulo) para evitar dois membros apontando para o mesmo usuário.
- Check de `status`.

**Observação MVP:** responsáveis de atividade referenciam `team_members` (domínio), não `users`.

### 3) `member_unavailabilities` (folgas/férias)
Indisponibilidades por pessoa.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | não | |
| team_member_id | UUID (FK `team_members.id`) | não | dono da indisponibilidade |
| type | TEXT/ENUM | não | `DAY_OFF` (folga) ou `VACATION` (férias) |
| start_date | DATE | não | início |
| end_date | DATE | não | fim |
| note | TEXT | sim | observação opcional |
| created_by_user_id | UUID (FK `users.id`) | sim | auditoria simples |
| created_at | TIMESTAMPTZ | não | default `now()` |
| updated_at | TIMESTAMPTZ | não | default `now()` |

**Índices/constraints**
- Check `start_date <= end_date`.
- Índice `idx_unavailabilities_member_dates (team_member_id, start_date, end_date)` para consulta de conflito.

### 4) `activities` (atividades)
Atividades/entregas acompanhadas pelo líder.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | não | |
| title | TEXT | não | obrigatório |
| description | TEXT | sim | observações/notas |
| assignee_member_id | UUID (FK `team_members.id`) | não | **1 responsável no MVP** |
| start_date | DATE | não | início planejado |
| end_date | DATE | não | prazo/fim planejado |
| status | TEXT/ENUM | não | `PLANNED`, `IN_PROGRESS`, `BLOCKED`, `DONE` |
| created_by_user_id | UUID (FK `users.id`) | sim | auditoria simples |
| created_at | TIMESTAMPTZ | não | default `now()` |
| updated_at | TIMESTAMPTZ | não | default `now()` |

**Índices/constraints**
- Check `start_date <= end_date`.
- Índices para filtros:
  - `idx_activities_assignee (assignee_member_id)`
  - `idx_activities_status (status)`
  - `idx_activities_dates (start_date, end_date)`

### 5) `app_settings` (configurações)
Configurações simples do sistema.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| key | TEXT (PK) | não | ex.: `availability_risk_days` |
| value_int | INTEGER | sim | usado para config numérica |
| value_text | TEXT | sim | flexibilidade futura |
| updated_by_user_id | UUID (FK `users.id`) | sim | auditoria |
| updated_at | TIMESTAMPTZ | não | default `now()` |

**Configuração MVP obrigatória**
- `availability_risk_days` (inteiro, padrão `3`, mínimo `0`)

## Relacionamentos (resumo)
- `users 1..0/1 --- 0/1 team_members` (opcional)
- `team_members 1 --- N member_unavailabilities`
- `team_members 1 --- N activities` (como responsável)
- `users 1 --- N activities/member_unavailabilities/app_settings` (auditoria opcional)

## Regras de integridade (MVP)
- Não permitir período inválido em atividades e indisponibilidades (`start_date <= end_date`).
- Não permitir atividade sem responsável (MVP).
- Não permitir mais de um responsável por atividade no modelo (coluna FK única).
- Permitir salvar atividade mesmo com conflito de agenda (regra aplicada na camada de aplicação como aviso).

## Evolução futura (compatibilidade)
- **Múltiplos responsáveis:** migrar para tabela de junção `activity_assignees(activity_id, team_member_id, role?)` e remover obrigatoriedade da FK única (ou manter como responsável principal).
- **Projetos:** criar `projects` e adicionar `project_id` nullable em `activities`.
- **Recorrência de folgas:** nova entidade `member_unavailability_rules` (não no MVP).

## Migrations (diretriz)
- Usar migrations versionadas (ferramenta a definir na tarefa de implementação; compatível com Next.js/PostgreSQL).
- Ordem sugerida:
  1. extensões/tipos (`pgcrypto`/`citext` se adotados, enums)
  2. `users`
  3. `team_members`
  4. `member_unavailabilities`
  5. `activities`
  6. `app_settings` + seed da chave `availability_risk_days=3`
- Toda migration deve ser idempotente no versionamento (uma vez aplicada, não editar; criar nova).
