# Visão do Produto — TechLead OS (MVP)

## Contexto
O TechLead OS é um sistema pessoal de apoio à liderança técnica para organizar pessoas do time, disponibilidade e atividades em um único lugar.

Esta visão define o **MVP aprovado** para documentação. A versão aprovada neste repositório prevalece sobre exemplos ou ideias não registradas.

## Problema
Hoje o acompanhamento de atividades, responsáveis e indisponibilidades (folgas/férias) pode ficar disperso, o que dificulta:
- saber quem está responsável por cada atividade;
- registrar observações importantes de execução;
- evitar alocação de alguém em atividade que conflita com férias/folga;
- antecipar riscos quando uma atividade termina muito perto das férias de uma pessoa.

## Objetivo do MVP
Permitir que um líder técnico (e usuários autorizados) cadastre pessoas, indisponibilidades e atividades, com alerta preventivo de conflito de agenda no momento da atribuição.

## Usuários e perfis
O sistema terá acesso por mais de uma pessoa, com perfis:

- **Tech Lead**: acesso de gestão. Pode cadastrar/editar pessoas, folgas/férias, atividades e configurações do sistema.
- **Desenvolvedor**: acesso de consulta e acompanhamento. Pode visualizar pessoas, indisponibilidades e atividades; permissões de edição serão limitadas (detalhamento fino na implementação, mantendo o princípio de menor privilégio).

> Observação: autenticação e controle de acesso fazem parte do MVP porque há múltiplos perfis. A implementação deve ser simples e segura.

## Escopo do MVP (aprovado)
1. **Cadastro de pessoas**
   - Nome, função/cargo e status (ativo/inativo).
2. **Cadastro de indisponibilidades**
   - Folgas e férias por pessoa.
   - Apenas **dias isolados/períodos cadastrados manualmente** (sem recorrência).
3. **Cadastro de atividades**
   - Título, descrição/observações, responsável, data de início, data de fim e status.
   - **Apenas 1 responsável por atividade** no MVP.
4. **Visualização e acompanhamento**
   - Lista de atividades com filtros básicos (pessoa, status, prazo/período).
   - Visualização de pessoas e suas indisponibilidades.
5. **Alerta de conflito ao atribuir atividade**
   - Ao cadastrar/editar atividade e vincular responsável, o sistema verifica conflitos com férias/folgas.
   - O alerta é **apenas informativo (não bloqueia o cadastro)**.
   - Tipos de alerta:
     - **Conflito direto**: atividade cruza período de folga/férias.
     - **Risco próximo**: atividade termina perto do início da folga/férias.
   - O limite de “perto” é **configurável** (padrão inicial sugerido: 3 dias).
6. **Configuração simples**
   - Parâmetro configurável para o limite de dias do alerta de risco próximo.

## Fora do escopo do MVP (futuras melhorias)
- Múltiplos responsáveis por atividade.
- Cadastro de projetos/épicos para agrupar atividades.
- Subtarefas/checklists dentro da atividade.
- Folgas recorrentes (ex.: toda sexta).
- Notificações por e-mail/Slack/Teams.
- Planejamento de capacidade, sprints, velocity ou métricas avançadas.
- Integrações com Jira/Azure DevOps/GitHub.
- Automação complexa de escalonamento.

## Premissas e restrições
- Stack aprovada: **React + Next.js + PostgreSQL**, com deploy previsto na **Vercel**.
- O uso principal é gestão de time pequeno/liderança técnica, com fluxo simples.
- O sistema deve priorizar simplicidade, segurança e testes.
- Não incluir dados corporativos sensíveis em serviços externos.
- Idioma: documentação em português brasileiro; código e commits em inglês.

## Critérios de sucesso do MVP
- É possível cadastrar pessoas, indisponibilidades e atividades.
- É possível identificar rapidamente quem está alocado e quando estará indisponível.
- O sistema alerta conflitos de agenda no momento da atribuição, sem bloquear o usuário.
- O limite de alerta próximo às férias é configurável.
- O fluxo principal funciona com testes cobrindo as regras de conflito.
