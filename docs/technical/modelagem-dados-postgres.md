# Modelagem de Dados (PostgreSQL) â€” MVP

## Objetivo
Definir o modelo de dados mÃ­nimo para suportar o MVP aprovado: pessoas do time, indisponibilidades (folgas/fÃ©rias), atividades, usuÃ¡rios/perfis e configuraÃ§Ã£o do alerta de risco.

## PrincÃ­pios
- Modelo simples, normalizado o suficiente para o MVP.
- Regras de integridade no banco (FKs, checks, enums) quando possÃ­vel.
- Datas de negÃ³cio em `DATE` (sem timezone) para evitar ambiguidades de dia.
- Auditoria mÃ­nima com `created_at` / `updated_at` (`TIMESTAMPTZ`).

## Entidades

### 1) `users` (acesso ao sistema)
Representa contas que acessam o sistema.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | nÃ£o | default `gen_random_uuid()` |
| name | TEXT | nÃ£o | nome de exibiÃ§Ã£o |
| email | CITEXT/TEXT | nÃ£o | Ãºnico (case-insensitive) |
| password_hash | TEXT | nÃ£o | hash seguro (nunca senha em texto puro) |
| role | TEXT/ENUM | nÃ£o | `TECH_LEAD` ou `DEVELOPER` |
| is_active | BOOLEAN | nÃ£o | default `true` |
| created_at | TIMESTAMPTZ | nÃ£o | default `now()` |
| updated_at | TIMESTAMPTZ | nÃ£o | default `now()` |

**Ãndices/constraints**
- `uq_users_email` (Ãºnico).
- Check de `role`.

### 2) `team_members` (pessoas do time)
Representa pessoas gerenciadas no domÃ­nio (podem ou nÃ£o ter login).

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | nÃ£o | |
| name | TEXT | nÃ£o | obrigatÃ³rio |
| role_title | TEXT | nÃ£o | funÃ§Ã£o/cargo (ex.: "Desenvolvedor", "QA") |
| status | TEXT/ENUM | nÃ£o | `ACTIVE` ou `INACTIVE` |
| user_id | UUID (FK `users.id`) | sim | opcional, vÃ­nculo com conta de acesso |
| created_at | TIMESTAMPTZ | nÃ£o | default `now()` |
| updated_at | TIMESTAMPTZ | nÃ£o | default `now()` |

**Ãndices/constraints**
- `uq_team_members_user_id` (Ãºnico quando nÃ£o nulo) para evitar dois membros apontando para o mesmo usuÃ¡rio.
- Check de `status`.

**ObservaÃ§Ã£o MVP:** responsÃ¡veis de atividade referenciam `team_members` (domÃ­nio), nÃ£o `users`.

### 3) `member_unavailabilities` (folgas/fÃ©rias)
Indisponibilidades por pessoa.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | nÃ£o | |
| team_member_id | UUID (FK `team_members.id`) | nÃ£o | dono da indisponibilidade |
| type | TEXT/ENUM | nÃ£o | `DAY_OFF` (folga) ou `VACATION` (fÃ©rias) |
| start_date | DATE | nÃ£o | inÃ­cio |
| end_date | DATE | nÃ£o | fim |
| note | TEXT | sim | observaÃ§Ã£o opcional |
| created_by_user_id | UUID (FK `users.id`) | sim | auditoria simples |
| created_at | TIMESTAMPTZ | nÃ£o | default `now()` |
| updated_at | TIMESTAMPTZ | nÃ£o | default `now()` |

**Ãndices/constraints**
- Check `start_date <= end_date`.
- Ãndice `idx_unavailabilities_member_dates (team_member_id, start_date, end_date)` para consulta de conflito.

### 4) `activities` (atividades)
Atividades/entregas acompanhadas pelo lÃ­der.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| id | UUID (PK) | nÃ£o | |
| title | TEXT | nÃ£o | obrigatÃ³rio |
| description | TEXT | sim | observaÃ§Ãµes/notas |
| assignee_member_id | UUID (FK `team_members.id`) | nÃ£o | **1 responsÃ¡vel no MVP** |
| start_date | DATE | nÃ£o | inÃ­cio planejado |
| end_date | DATE | nÃ£o | prazo/fim planejado |
| status | TEXT/ENUM | nÃ£o | `PLANNED`, `IN_PROGRESS`, `BLOCKED`, `DONE` |
| created_by_user_id | UUID (FK `users.id`) | sim | auditoria simples |
| created_at | TIMESTAMPTZ | nÃ£o | default `now()` |
| updated_at | TIMESTAMPTZ | nÃ£o | default `now()` |

**Ãndices/constraints**
- Check `start_date <= end_date`.
- Ãndices para filtros:
  - `idx_activities_assignee (assignee_member_id)`
  - `idx_activities_status (status)`
  - `idx_activities_dates (start_date, end_date)`

### 5) `app_settings` (configuraÃ§Ãµes)
ConfiguraÃ§Ãµes simples do sistema.

| Campo | Tipo | Nulo | Regras |
|---|---|---:|---|
| key | TEXT (PK) | nÃ£o | ex.: `availability_risk_days` |
| value_int | INTEGER | sim | usado para config numÃ©rica |
| value_text | TEXT | sim | flexibilidade futura |
| updated_by_user_id | UUID (FK `users.id`) | sim | auditoria |
| updated_at | TIMESTAMPTZ | nÃ£o | default `now()` |

**ConfiguraÃ§Ã£o MVP obrigatÃ³ria**
- `availability_risk_days` (inteiro, padrÃ£o `3`, mÃ­nimo `0`)

## Relacionamentos (resumo)
- `users 1..0/1 --- 0/1 team_members` (opcional)
- `team_members 1 --- N member_unavailabilities`
- `team_members 1 --- N activities` (como responsÃ¡vel)
- `users 1 --- N activities/member_unavailabilities/app_settings` (auditoria opcional)

## Regras de integridade (MVP)
- NÃ£o permitir perÃ­odo invÃ¡lido em atividades e indisponibilidades (`start_date <= end_date`).
- NÃ£o permitir atividade sem responsÃ¡vel (MVP).
- NÃ£o permitir mais de um responsÃ¡vel por atividade no modelo (coluna FK Ãºnica).
- Permitir salvar atividade mesmo com conflito de agenda (regra aplicada na camada de aplicaÃ§Ã£o como aviso).

## EvoluÃ§Ã£o futura (compatibilidade)
- **MÃºltiplos responsÃ¡veis:** migrar para tabela de junÃ§Ã£o `activity_assignees(activity_id, team_member_id, role?)` e remover obrigatoriedade da FK Ãºnica (ou manter como responsÃ¡vel principal).
- **Projetos:** criar `projects` e adicionar `project_id` nullable em `activities`.
- **RecorrÃªncia de folgas:** nova entidade `member_unavailability_rules` (nÃ£o no MVP).

## Migrations (diretriz)
- Usar migrations versionadas (ferramenta a definir na tarefa de implementaÃ§Ã£o; compatÃ­vel com Next.js/PostgreSQL).
- Ordem sugerida:
  1. extensÃµes/tipos (`pgcrypto`/`citext` se adotados, enums)
  2. `users`
  3. `team_members`
  4. `member_unavailabilities`
  5. `activities`
  6. `app_settings` + seed da chave `availability_risk_days=3`
- Toda migration deve ser idempotente no versionamento (uma vez aplicada, nÃ£o editar; criar nova).
