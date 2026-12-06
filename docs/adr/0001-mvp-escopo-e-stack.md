# ADR 0001 â€” Escopo do MVP e Stack Inicial

- **Status:** Aceito
- **Data:** 2026-12-05
- **Decisores:** UsuÃ¡rio (solicitante) + agente (registro)

## Contexto
Foi solicitado um sistema para ajudar na gestÃ£o de time e atividades de lideranÃ§a tÃ©cnica. O repositÃ³rio nÃ£o possuÃ­a documentaÃ§Ã£o de produto/stack registrada e o `AGENTS.md` exige aprovaÃ§Ã£o de escopo e stack antes de implementaÃ§Ã£o.

As necessidades aprovadas para o MVP incluem cadastro de pessoas, folgas/fÃ©rias, atividades com observaÃ§Ãµes e alerta de conflito de agenda ao atribuir responsÃ¡vel.

## DecisÃ£o

### Escopo MVP aprovado
- GestÃ£o pessoal com acesso por mÃºltiplos usuÃ¡rios e perfis **Tech Lead** e **Desenvolvedor**.
- Cadastro de pessoas (nome, funÃ§Ã£o, status).
- Cadastro de indisponibilidades (folgas/fÃ©rias) por dias isolados/perÃ­odos manuais (sem recorrÃªncia).
- Cadastro de atividades com **1 responsÃ¡vel** (MVP), datas, status e observaÃ§Ãµes.
- Alerta de conflito de indisponibilidade ao atribuir responsÃ¡vel:
  - **nÃ£o bloqueante** (apenas aviso);
  - conflito direto por sobreposiÃ§Ã£o;
  - risco prÃ³ximo com limite **configurÃ¡vel** (padrÃ£o inicial 3 dias).
- Listagem/filtros bÃ¡sicos de atividades.

### Fora do MVP (melhorias futuras)
- MÃºltiplos responsÃ¡veis por atividade.
- Cadastro de projetos para agrupar atividades.
- Subtarefas, recorrÃªncia, notificaÃ§Ãµes externas e automaÃ§Ãµes avanÃ§adas.

### Stack aprovada
- **Frontend/Fullstack:** React + Next.js
- **Banco de dados:** PostgreSQL
- **Deploy alvo:** Vercel

## ConsequÃªncias

### Positivas
- MVP simples e rÃ¡pido de validar.
- Stack alinhada ao deploy na Vercel.
- Regras crÃ­ticas de conflito ficam explÃ­citas desde o inÃ­cio.

### Trade-offs / LimitaÃ§Ãµes
- Sem mÃºltiplos responsÃ¡veis e sem projetos no MVP (menos flexibilidade inicial).
- A autenticaÃ§Ã£o/perfis adicionam complexidade mÃ­nima necessÃ¡ria, mas ainda dentro do MVP por causa do acesso multiusuÃ¡rio.
- Regras de recorrÃªncia e notificaÃ§Ãµes ficam para depois.

## PrÃ³ximos passos (apÃ³s esta documentaÃ§Ã£o)
1. Definir modelagem de dados e migrations (PostgreSQL).
2. Definir estratÃ©gia de autenticaÃ§Ã£o/autorizaÃ§Ã£o simples para os perfis.
3. Implementar por tarefas pequenas (P0), com testes das regras de conflito.
