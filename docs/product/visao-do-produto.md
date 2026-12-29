# Visão do Produto — TechLead OS (MVP)

## Contexto
O **TechLead OS** é um sistema de apoio à liderança técnica para organizar o time, indisponibilidades (folgas/férias) e atividades em um único lugar, com experiência visual e de produto alinhada ao design system da pasta `design/`.

Esta visão define o **MVP aprovado** para documentação. A versão aprovada neste repositório prevalece sobre exemplos ou ideias não registradas.

## Problema
O acompanhamento de atividades, responsáveis e indisponibilidades pode ficar disperso, o que dificulta:
- saber quem está responsável por cada atividade;
- registrar observações importantes de execução;
- evitar alocação de alguém em atividade que conflita com férias/folga;
- antecipar riscos quando uma atividade termina muito perto de uma indisponibilidade.

## Objetivo do MVP
Permitir que um líder técnico (e usuários autorizados) cadastre membros do time, indisponibilidades e atividades, com alerta preventivo de conflito de agenda no momento da atribuição.

## Usuários e perfis
O sistema terá acesso por mais de uma pessoa, com perfis:

- **Tech Lead**: acesso de gestão. Pode cadastrar/editar membros, folgas/férias, atividades, times e configurações do sistema.
- **Desenvolvedor**: acesso **somente leitura** (princípio de menor privilégio). Não cria/edita daily, atividades, membros, times nem usuários; na daily e no dashboard vê somente os próprios dados, impedimentos e pendências (em “Pendentes hoje”, apenas o próprio status). Blocos de disponibilidade/conflitos do dashboard podem exibir nomes do time para o desenvolvedor autenticado (decisão explícita). **Exceção (FEAT-005):** no recurso de Anotações, pode criar/editar/excluir apenas as próprias anotações e ler anotações públicas (somente leitura para terceiros).

## Escopo do MVP (aprovado, alinhado ao design)
1. **Time e férias (membros)**
   - Cadastro de membros com nome, função/cargo e status (ativo/inativo).
   - Visualização dos membros do time.
2. **Time e férias (indisponibilidades)**
   - Folgas e férias por pessoa.
   - Apenas dias isolados/períodos cadastrados manualmente (sem recorrência).
   - Visualização em lista e visão de calendário mensal de férias (padrão do design).
3. **Quadro de atividades**
   - Título, descrição/observações, responsável, data de início, data de fim e status.
   - **Apenas 1 responsável por atividade** no MVP.
   - Acompanhamento visual em quadro por status (padrão do design) com filtros básicos (pessoa, status, período).
4. **Alerta de conflito ao atribuir atividade**
   - Ao cadastrar/editar atividade e vincular responsável, o sistema verifica conflitos com férias/folgas.
   - O alerta é **apenas informativo (não bloqueia o cadastro)**.
   - Tipos de alerta:
     - **Conflito direto**: atividade cruza período de folga/férias.
     - **Risco próximo**: atividade termina perto do início da folga/férias.
   - O limite de proximidade é **configurável** (padrão inicial: 3 dias).
5. **Configuração simples**
   - Parâmetro configurável para o limite de dias do alerta de risco próximo.
6. **Times e seletor global (FEAT-004, aprovado em 28/12/2026)**
   - Entidade **Time** (`ACTIVE`/`INACTIVE`), com nome único case-insensitive; cadastro/configuração apenas para Tech Lead em `/admin/teams`.
   - Cada membro pertence a **0 ou 1 time**.
   - **Seletor global** no topo: filtra as telas operacionais (Dashboard, Quadro de atividades, Time e férias, Indisponibilidades e Daily) pelo `teamId` selecionado; lista apenas times ativos.
   - **“Todos os times”** (padrão) preserva a visão geral atual; `teamId` inválido ou de time inativo cai para “Todos os times”.
   - O seletor é um **filtro de visualização**: não altera permissões. Trocar de time reseta os filtros da URL e preserva `teamId` na navegação e após salvar.
   - **Cadastros administrativos são globais** (usuários, times e configurações), com aviso explícito na UI.
7. **Anotações (FEAT-005, aprovado em 29/12/2026)**
    - Anotações pessoais de cada usuário autenticado, com título opcional derivado do início do conteúdo.
    - Marcação opcional como pública para leitura por todos os usuários autenticados; edição/exclusão apenas pelo autor.
    - Não filtradas pelo seletor de time (recurso pessoal).

## Padrão de produto/UI (design)
- Nome do produto: **TechLead OS**.
- Navegação principal: **Início**, **Quadro de atividades**, **Time e férias**, **Anotações**.
- Linguagem visual: design system da pasta `design/` (tokens, tipografia Sora/Manrope/JetBrains Mono, paleta teal/warning/success, componentes soft tactile).
- Rótulos de status de atividade no padrão do design: **A fazer**, **Em progresso**, **Em revisão**, **Concluído**.

## Fora do escopo do MVP (futuras melhorias)
- Múltiplos responsáveis por atividade.
- Cadastro de projetos/épicos para agrupar atividades.
- Subtarefas/checklists persistidas no backend (além de evolução de UX).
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
- É possível cadastrar membros, indisponibilidades e atividades.
- É possível identificar rapidamente quem está alocado e quando estará indisponível.
- O sistema alerta conflitos de agenda no momento da atribuição, sem bloquear o usuário.
- O limite de alerta próximo às férias é configurável.
- O fluxo principal funciona com testes cobrindo as regras de conflito.
- A UI segue o padrão visual definido na pasta `design/`.
