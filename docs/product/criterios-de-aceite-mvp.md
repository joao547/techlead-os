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
