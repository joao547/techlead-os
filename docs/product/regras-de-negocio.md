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
