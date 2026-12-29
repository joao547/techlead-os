# Critérios de Aceite — MVP

## CA-01 — Cadastro de membros do time
- [ ] É possível criar um membro informando nome e função.
- [ ] É possível marcar o membro como ativo/inativo.
- [ ] É possível listar membros cadastrados.
- [ ] A UI/fluxo impede cadastro sem nome ou sem função.

## CA-02 — Cadastro de indisponibilidades (folgas/férias)
- [ ] É possível cadastrar uma indisponibilidade para um membro com tipo (folga ou férias), data de início e data de fim.
- [ ] O sistema rejeita período inválido (início maior que fim).
- [ ] É possível listar indisponibilidades por pessoa.

## CA-03 — Cadastro de atividades
- [ ] É possível cadastrar atividade com título, responsável, data de início, data de fim e status.
- [ ] O campo de observações permite registrar notas livres.
- [ ] O sistema rejeita período inválido (início maior que fim).
- [ ] O MVP permite apenas **um responsável** por atividade.

## CA-04 — Quadro e filtros de atividades
- [ ] É possível visualizar atividades no quadro (A fazer / Em progresso / Em revisão / Concluído).
- [ ] É possível filtrar atividades por responsável.
- [ ] É possível filtrar atividades por status.
- [ ] É possível filtrar/visualizar por período (prazo).

## CA-05 — Alerta de conflito direto (não bloqueante)
- [ ] Ao atribuir pessoa com férias/folga que cruza o período da atividade, o sistema exibe aviso de conflito.
- [ ] O aviso mostra pessoa, tipo e período da indisponibilidade.
- [ ] O cadastro/edição da atividade **não é bloqueado** por esse conflito.
- [ ] O usuário consegue confirmar e salvar mesmo após o aviso.

## CA-06 — Alerta de risco próximo às férias/folgas (não bloqueante)
- [ ] Ao atribuir pessoa cuja indisponibilidade começa até `N` dias após o fim da atividade, o sistema exibe aviso de risco.
- [ ] O aviso informa quantos dias faltam entre o fim da atividade e o início da indisponibilidade.
- [ ] O valor de `N` é configurável.
- [ ] O cadastro/edição da atividade **não é bloqueado** por esse risco.

## CA-07 — Configuração do limite de risco
- [ ] Existe uma configuração para o limite de dias (`N`).
- [ ] O valor padrão inicial é 3.
- [ ] O sistema valida `N` como inteiro maior ou igual a 0.

## CA-08 — Perfis de acesso (MVP)
- [ ] Existem perfis `Tech Lead` e `Desenvolvedor`.
- [ ] Usuário Tech Lead consegue acessar fluxos de gestão (time, indisponibilidades, atividades e configuração).
- [ ] Usuário Desenvolvedor consegue acessar visualização das informações do time/atividades.
- [ ] Acesso não autorizado é negado com mensagem adequada.

## CA-09 — Qualidade mínima (antes de concluir implementação futura)
- [ ] Regras de conflito e risco possuem testes automatizados (casos positivos e negativos).
- [ ] Testes de UI/integração cobrem o fluxo de aviso não bloqueante.
- [ ] Não há segredos expostos no repositório.
- [ ] A UI segue o padrão visual da pasta `design/` (TechLead OS).

## CA-10 — Times e seletor global (FEAT-004, aprovado em 28/12/2026)
- [ ] `TECH_LEAD` consegue cadastrar e editar times em `/admin/teams`, `/admin/teams/new` e `/admin/teams/[id]/edit` (status `ACTIVE`/`INACTIVE`); `DEVELOPER` não consegue mutar times nem vínculos.
- [ ] O nome do time é único case-insensitive (validação na action + índice `uq_teams_name_lower` em `LOWER(name)`), com erro `"Já existe um time com esse nome."`.
- [ ] Cada membro pode ser vinculado a no máximo 1 time (ou nenhum); vínculo novo/troca para time inativo ou inexistente é rejeitado com `"Time inválido ou inativo."`, e salvar outros campos mantendo vínculo inativo atual é permitido.
- [ ] O seletor global aparece no topo, lista apenas times `ACTIVE` + “Todos os times”, e filtra as telas operacionais (Dashboard, Quadro, Time e férias, Indisponibilidades e Daily).
- [ ] “Todos os times” (inclusive `teamId` ausente/`all`/inválido/não-`ACTIVE`) restaura a visão geral atual.
- [ ] `teamId` é preservado em links de navegação, Voltar/Cancelar e redirects pós-save; trocar de time reseta todos os demais filtros/parâmetros da URL.
- [ ] Em `/admin/users`, `/admin/settings`, `/admin/teams` e subpáginas, o seletor é visível mas os cadastros são globais, com aviso explícito na UI.
- [ ] `DEVELOPER` é somente leitura e vê somente os próprios dados/impedimentos/pendências na daily e no dashboard (“Pendentes hoje” = apenas próprio status); blocos de disponibilidade/conflitos do dashboard podem exibir nomes do time.
- [ ] Em `/activities`, `from` e `to` funcionam de forma independente; `from > to` descarta ambos.
- [ ] As migrations `20261210232542_add_teams` e `20261227232946_team_name_unique` foram aplicadas no banco local de desenvolvimento/teste (validação em banco limpo e aplicação em staging/produção pendentes de autorização).

## CA-11 — Anotações (FEAT-005, aprovado em 29/12/2026)
- [ ] A aba "Anotações" aparece na navegação desktop e mobile para `TECH_LEAD` e `DEVELOPER`.
- [ ] Usuário autenticado cria anotação com conteúdo obrigatório (trim, máx. 10.000 caracteres); título vazio é derivado do início do conteúdo normalizado (≤ 60 caracteres, com `"…"` quando truncado); título informado é opcional (trim, máx. 120 caracteres).
- [ ] Anotação privada é visível, editável e excluível somente pelo autor; terceiros não acessam (`404`/erro sem vazar existência) nem enumeram.
- [ ] Anotação pública é legível por todos os usuários autenticados (somente leitura) e apenas o autor edita/exclui.
- [ ] Filtro "Minhas" (padrão) / "Públicas" funciona, com autor exibido nas públicas, ordenação por `updatedAt` descendente e estados vazios distintos.
- [ ] Alternar pública/privada funciona na edição.
- [ ] Excluir exige confirmação explícita e remove a anotação.
- [ ] `DEVELOPER` pode gerenciar apenas as próprias anotações e ler públicas, sem afetar as demais restrições de somente leitura.
- [ ] Seletor de time permanece visível no shell e não filtra a aba de anotações.
- [ ] Server Actions validam sessão, autoria e inputs no servidor (autor nunca vem do formulário).
- [ ] `npm run test`, `npm run build`, `npx tsc --noEmit` executados com saída real registrada e migration aplicada no banco local de desenvolvimento/teste.
