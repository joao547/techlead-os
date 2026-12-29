# Regras de Negócio — MVP

## RN-01 — Perfis de acesso
- O sistema possui pelo menos dois perfis: **Tech Lead** e **Desenvolvedor**.
- Tech Lead possui acesso de gestão (time/membros, indisponibilidades, atividades e configuração).
- Desenvolvedor possui acesso de consulta e acompanhamento (escopo mínimo de edição definido na implementação, com menor privilégio).

## RN-02 — Cadastro de membros do time
- Cada membro deve ter nome e função.
- O membro pode estar ativo ou inativo.
- Membros inativos não devem ser sugeridos para novas atribuições (podem permanecer no histórico).

## RN-03 — Indisponibilidades (folgas/férias)
- Uma indisponibilidade pertence a um membro.
- Tipos suportados no MVP: **folga** e **férias**.
- O cadastro é por dias isolados ou período informado manualmente (sem recorrência).
- Data de início deve ser menor ou igual à data de fim.

## RN-04 — Atividades
- Cada atividade possui: título, descrição/observações (opcional), responsável (1 no MVP), data de início, data de fim e status.
- Status do MVP (rótulos no padrão do design): `A fazer` (`PLANNED`), `Em progresso` (`IN_PROGRESS`), `Em revisão` (`BLOCKED`), `Concluído` (`DONE`).
- Data de início deve ser menor ou igual à data de fim.
- No MVP, a atividade aceita **apenas um responsável**.

## RN-05 — Alerta de conflito de indisponibilidade (não bloqueante)
Ao cadastrar ou editar uma atividade com responsável, o sistema deve avaliar conflitos com indisponibilidades da pessoa e exibir aviso (sem bloquear o salvamento).

### RN-05.1 — Conflito direto
Há conflito direto quando os períodos se sobrepõem:
- `atividade.inicio <= indisponibilidade.fim` **e** `atividade.fim >= indisponibilidade.inicio`

Resultado esperado: aviso de conflito com identificação da pessoa, tipo (folga/férias), período da indisponibilidade e período da atividade.

### RN-05.2 — Risco próximo às férias/folgas
Há risco próximo quando a atividade termina perto do início da indisponibilidade:
- `0 <= (indisponibilidade.inicio - atividade.fim) <= N dias`

Onde `N` é o limite configurável.

Resultado esperado: aviso de risco próximo com a quantidade de dias entre o fim da atividade e o início da indisponibilidade.

## RN-06 — Configuração do limite de risco
- O limite `N` (dias) do alerta de risco próximo deve ser configurável.
- Valor padrão inicial: **3 dias**.
- O valor deve ser um inteiro >= 0.
- Alterações no valor afetam validações futuras (não reescrevem histórico).

## RN-07 — Comportamento do aviso
- O aviso não impede o salvamento da atividade.
- O usuário deve receber mensagem clara com o motivo do alerta.
- Quando houver múltiplos conflitos/riscos para a mesma atribuição, todos os alertas relevantes devem ser exibidos.

## RN-08 — Escopo reduzido (decisão aprovada)
- Sem múltiplos responsáveis no MVP.
- Sem projetos no MVP.
- Sem subtarefas persistidas no MVP.
- Sem recorrência de folgas no MVP.
- A UI deve seguir o padrão da pasta `design/` (TechLead OS: navegação Início / Quadro de atividades / Time e férias).
- Essas funcionalidades devem ser registradas como melhorias futuras no backlog.

## RN-09 — Entidade Time e status (FEAT-004, aprovada em 28/12/2026)
- Existe a entidade **Time**, gerenciada apenas por `TECH_LEAD` em `/admin/teams` (lista, `/admin/teams/new`, `/admin/teams/[id]/edit`).
- Status do time: `ACTIVE` ou `INACTIVE`.
- O seletor e a edição de vínculo listam apenas times `ACTIVE` (na edição de membro, também é exibido o time atual do membro mesmo se inativo).

## RN-10 — Unicidade do nome do time
- O nome do time é obrigatório (trim) e **único case-insensitive** (`LOWER(name)`), validado na action `src/app/admin/teams/actions.ts` e garantido pelo índice único `uq_teams_name_lower`.
- Nome duplicado retorna erro de campo: `"Já existe um time com esse nome."`.

## RN-11 — Vínculo membro ↔ time
- Cada membro pode estar vinculado a **0 ou 1 time** (sem múltiplos times).
- Vínculo novo ou troca para time `INACTIVE` ou inexistente é rejeitado no servidor com `"Time inválido ou inativo."`.
- Na edição de membro, salvar outros campos mantendo o vínculo atual é permitido; a validação de time ativo só ocorre quando o vínculo muda.

## RN-12 — Seletor global de time
- O seletor no topo filtra as **telas operacionais** por `teamId` (Dashboard, Quadro de atividades, Time e férias, Indisponibilidades e Daily); em `/activities`, `teamId` filtra por `assignee.teamId`.
- O seletor é **filtro de visualização**: não altera permissões nem o escopo de dados por perfil.
- **“Todos os times”** (sem `teamId`, `teamId=all`, UUID inválido ou time não-`ACTIVE`) preserva a visão geral atual.
- `teamId` de FormData/searchParams é validado por `parseTeamContext` (UUID ou `all`).
- Ao trocar de time, **todos** os filtros/parâmetros da URL são resetados (mantém apenas `teamId`); `teamId` é preservado em links Voltar/Cancelar e redirects pós-save.
- Parâmetros de período em `/activities`: `from` e `to` são independentes; `from > to` descarta ambos.
- A aba de **Anotações** (RN-15) **não é filtrada** pelo seletor (recurso pessoal); o seletor permanece visível no shell, sem efeito na listagem de anotações.

## RN-13 — Cadastros administrativos globais
- Em `/admin/users`, `/admin/settings`, `/admin/teams` e subpáginas, o seletor permanece visível no shell, mas os cadastros são **globais** (não filtrados por time), com aviso explícito na UI.

## RN-14 — Privacidade e leitura do Desenvolvedor
- `DEVELOPER` é **somente leitura**: não cria/edita daily, atividades, membros, times nem usuários; `TECH_LEAD` vê e gerencia tudo.
- Na daily e no dashboard, `DEVELOPER` vê somente os próprios dados, impedimentos e pendências; “Pendentes hoje” exibe apenas o próprio status (sem nomes de terceiros).
- Blocos de disponibilidade/conflitos do dashboard podem exibir nomes do time para `DEVELOPER` autenticado (decisão explícita).
- **Exceção (RN-15 — Anotações):** no recurso de Anotações, `DEVELOPER` pode criar, editar e excluir **apenas as próprias** anotações e ler anotações públicas de terceiros (somente leitura para terceiros). Essa exceção é exclusiva de Anotações e não altera as demais restrições de somente leitura.

## RN-15 — Anotações (FEAT-005, aprovada em 29/12/2026)

### RN-15.1 — Campos e criação
- `content` é obrigatório (trim não vazio; máximo 10.000 caracteres).
- `title` é opcional (trim; se vazio, armazenar `null`; máximo 120 caracteres).
- `isPublic` padrão `false` (checkbox desmarcado).
- `authorUserId` é sempre o usuário autenticado da sessão; nunca aceito do formulário.
- Criação/edição/exclusão exige sessão válida: páginas redirecionam para `/login`; Server Actions retornam `{ ok: false, message: "Não autenticado." }` sem executar mutação.

### RN-15.2 — Título efetivo
- Se `title` preenchido: exibir o título (trim).
- Caso contrário: derivar do `content` — normalizar espaços em branco (incluindo quebras de linha) para espaço simples, aplicar trim e truncar em **60 caracteres**; se exceder, cortar em 59 e acrescentar `"…"` (total ≤ 60).
- A derivação é feita por helper puro (`deriveNoteTitle`) na exibição (não persistida), evitando título obsoleto após edição do conteúdo.
- Conteúdo vazio após trim é inválido (não há fallback vazio).

### RN-15.3 — Visibilidade e permissões
- Anotação privada (`isPublic=false`): visível e editável apenas pelo autor.
- Anotação pública (`isPublic=true`): visível para todos os usuários autenticados; editável/excluível apenas pelo autor.
- Filtro **Minhas** (padrão): anotações do usuário autenticado (privadas e públicas).
- Filtro **Públicas**: todas as anotações públicas (inclusive as do próprio autor), exibindo nome do autor.
- Acesso a anotação privada de terceiro (ou edição/exclusão de pública de terceiro) retorna **404** (erro sem vazar existência).
- Server Actions rejeitam mutação de anotação de terceiro no servidor (não confiar apenas na UI).
- `DEVELOPER` pode criar/editar/excluir somente as próprias anotações e ler públicas; `TECH_LEAD` vê públicas e edita apenas as próprias.
- Anotações públicas NÃO podem ser editadas/excluídas por terceiros (nem por `TECH_LEAD`).

### RN-15.4 — Listagem e ordenação
- Ordenação: `updatedAt` descendente.
- Exibir: título efetivo, **conteúdo completo** (não há rota de detalhe; a listagem é o único meio de leitura das anotações públicas de terceiros), data de atualização (`createdAt`/`updatedAt`), autor (nas públicas e/ou quando renderizado), indicador `Pública`/`Privada` nas "Minhas".
- Estados vazios distintos para "Minhas" e "Públicas".
- Exclusão exige confirmação explícita na UI.
