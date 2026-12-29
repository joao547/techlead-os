# Autenticação e Perfis — Diretriz Técnica (MVP)

## Objetivo
Definir o fluxo mínimo de autenticação e autorização para suportar acesso multiusuário com perfis **Tech Lead** e **Desenvolvedor**, conforme MVP aprovado.

## Perfis (roles)
- `TECH_LEAD`: gestão completa do MVP.
- `DEVELOPER`: consulta/acompanhamento (menor privilégio).

## Matriz de permissões (MVP)

| Recurso/Ação | Tech Lead | Desenvolvedor |
|---|---:|---:|
| Login/logout | Sim | Sim |
| Ver lista de membros do time | Sim | Sim |
| Criar/editar membro | Sim | Não |
| Ativar/inativar membro | Sim | Não |
| Ver indisponibilidades | Sim | Sim |
| Criar/editar indisponibilidade | Sim | Não |
| Ver atividades | Sim | Sim |
| Criar/editar atividade | Sim | Não (MVP) |
| Ver alertas de conflito no cadastro/edição | Sim | N/A (se não editar) |
| Configurar `availability_risk_days` | Sim | Não |
| Ver anotações públicas | Sim | Sim |
| Ver anotações privadas próprias | Sim | Sim |
| Criar/editar/excluir anotações próprias | Sim | Sim |
| Editar/excluir anotações de terceiros | Não | Não |

> A matriz pode ser refinada na implementação, mas sem ampliar escopo. Padrão do MVP: Desenvolvedor = leitura. **Exceção (FEAT-005, 29/12/2026):** em Anotações, ambos os perfis criam/editam/excluem apenas as próprias anotações e leem anotações públicas (somente leitura para terceiros); anotações privadas de terceiro e mutações de terceiros não são permitidas (`404`/erro sem vazar existência). Essa exceção é exclusiva do recurso de Anotações (RN-15) e não altera as demais restrições de perfil.

## Fluxo de autenticação (proposto)

### Login
1. Usuário informa e-mail e senha.
2. Sistema valida credenciais (hash de senha no banco).
3. Sistema cria sessão autenticada (cookie HTTP-only, secure em produção).
4. Usuário é redirecionado para a área interna.

### Sessão
- Sessão server-side ou token de sessão assinado (decisão de biblioteca na implementação).
- Cookie `HttpOnly`, `SameSite=Lax` (ou `Strict` se viável), `Secure` em produção.
- Expiração por inatividade/tempo máximo (definir na implementação).

### Logout
- Invalida sessão no servidor (ou revoga token/sessão).
- Remove cookie.

## Autorização (aplicação)

### Camada de UI (Next.js)
- Rotas protegidas exigem sessão válida.
- Itens de menu/ações de escrita ocultos para `DEVELOPER`.
- Ocultar ação não substitui autorização no backend.

### Camada de API/Server Actions
- Toda mutação (criar/editar/configurar) valida sessão e role.
- `TECH_LEAD` obrigatório para ações de gestão.
- Retornar `401` (não autenticado) ou `403` (sem permissão) com mensagem segura.

## Regras de segurança mínimas
- Senhas com hash forte (ex.: Argon2/bcrypt) — nunca armazenar senha em texto puro.
- Não logar segredos, senha ou hash.
- Mensagens de login genéricas ("credenciais inválidas") para não vazar existência de conta.
- Validação de input no servidor (zod/schema equivalente na implementação).
- Proteção CSRF conforme estratégia de sessão escolhida.
- Rate limit básico em login (quando viável na stack/infra).

## Provisionamento inicial (MVP)
Para simplificar o MVP:
- Usuários podem ser criados por seed/script administrativo inicial (primeiro Tech Lead) ou tela interna restrita ao Tech Lead.
- Não haverá auto-cadastro público no MVP.

## Dados e vínculo com pessoas do time
- `users` = conta de acesso.
- `team_members` = pessoa do time (domínio).
- Vínculo opcional (`team_members.user_id`) para casos em que o membro também acessa o sistema.
- O responsável por atividade é sempre `team_member`, mesmo que não tenha usuário.

## Considerações para Vercel + Next.js
- Preferir verificação de sessão no servidor (Server Components/Route Handlers/Server Actions).
- Evitar lógica de autorização apenas no cliente.
- Variáveis de segredo (chaves de sessão/auth) somente em ambiente seguro (`.env` local / Vercel env), nunca no repositório.

## Pendências de decisão (implementação)
- Biblioteca de auth (ex.: Auth.js/NextAuth ou implementação própria simples) — definir na tarefa de implementação.
- Estratégia de sessão (JWT vs sessão em banco).
- Política de expiração de sessão e bloqueio após tentativas falhas.
