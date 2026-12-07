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
