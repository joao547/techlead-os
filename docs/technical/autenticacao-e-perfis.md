# AutenticaÃ§Ã£o e Perfis â€” Diretriz TÃ©cnica (MVP)

## Objetivo
Definir o fluxo mÃ­nimo de autenticaÃ§Ã£o e autorizaÃ§Ã£o para suportar acesso multiusuÃ¡rio com perfis **Tech Lead** e **Desenvolvedor**, conforme MVP aprovado.

## Perfis (roles)
- `TECH_LEAD`: gestÃ£o completa do MVP.
- `DEVELOPER`: consulta/acompanhamento (menor privilÃ©gio).

## Matriz de permissÃµes (MVP)

| Recurso/AÃ§Ã£o | Tech Lead | Desenvolvedor |
|---|---:|---:|
| Login/logout | Sim | Sim |
| Ver lista de membros do time | Sim | Sim |
| Criar/editar membro | Sim | NÃ£o |
| Ativar/inativar membro | Sim | NÃ£o |
| Ver indisponibilidades | Sim | Sim |
| Criar/editar indisponibilidade | Sim | NÃ£o |
| Ver atividades | Sim | Sim |
| Criar/editar atividade | Sim | NÃ£o (MVP) |
| Ver alertas de conflito no cadastro/ediÃ§Ã£o | Sim | N/A (se nÃ£o editar) |
| Configurar `availability_risk_days` | Sim | NÃ£o |

> A matriz pode ser refinada na implementaÃ§Ã£o, mas sem ampliar escopo. PadrÃ£o do MVP: Desenvolvedor = leitura.

## Fluxo de autenticaÃ§Ã£o (proposto)

### Login
1. UsuÃ¡rio informa e-mail e senha.
2. Sistema valida credenciais (hash de senha no banco).
3. Sistema cria sessÃ£o autenticada (cookie HTTP-only, secure em produÃ§Ã£o).
4. UsuÃ¡rio Ã© redirecionado para a Ã¡rea interna.

### SessÃ£o
- SessÃ£o server-side ou token de sessÃ£o assinado (decisÃ£o de biblioteca na implementaÃ§Ã£o).
- Cookie `HttpOnly`, `SameSite=Lax` (ou `Strict` se viÃ¡vel), `Secure` em produÃ§Ã£o.
- ExpiraÃ§Ã£o por inatividade/tempo mÃ¡ximo (definir na implementaÃ§Ã£o).

### Logout
- Invalida sessÃ£o no servidor (ou revoga token/sessÃ£o).
- Remove cookie.

## AutorizaÃ§Ã£o (aplicaÃ§Ã£o)

### Camada de UI (Next.js)
- Rotas protegidas exigem sessÃ£o vÃ¡lida.
- Itens de menu/aÃ§Ãµes de escrita ocultos para `DEVELOPER`.
- Ocultar aÃ§Ã£o nÃ£o substitui autorizaÃ§Ã£o no backend.

### Camada de API/Server Actions
- Toda mutaÃ§Ã£o (criar/editar/configurar) valida sessÃ£o e role.
- `TECH_LEAD` obrigatÃ³rio para aÃ§Ãµes de gestÃ£o.
- Retornar `401` (nÃ£o autenticado) ou `403` (sem permissÃ£o) com mensagem segura.

## Regras de seguranÃ§a mÃ­nimas
- Senhas com hash forte (ex.: Argon2/bcrypt) â€” nunca armazenar senha em texto puro.
- NÃ£o logar segredos, senha ou hash.
- Mensagens de login genÃ©ricas ("credenciais invÃ¡lidas") para nÃ£o vazar existÃªncia de conta.
- ValidaÃ§Ã£o de input no servidor (zod/schema equivalente na implementaÃ§Ã£o).
- ProteÃ§Ã£o CSRF conforme estratÃ©gia de sessÃ£o escolhida.
- Rate limit bÃ¡sico em login (quando viÃ¡vel na stack/infra).

## Provisionamento inicial (MVP)
Para simplificar o MVP:
- UsuÃ¡rios podem ser criados por seed/script administrativo inicial (primeiro Tech Lead) ou tela interna restrita ao Tech Lead.
- NÃ£o haverÃ¡ auto-cadastro pÃºblico no MVP.

## Dados e vÃ­nculo com pessoas do time
- `users` = conta de acesso.
- `team_members` = pessoa do time (domÃ­nio).
- VÃ­nculo opcional (`team_members.user_id`) para casos em que o membro tambÃ©m acessa o sistema.
- O responsÃ¡vel por atividade Ã© sempre `team_member`, mesmo que nÃ£o tenha usuÃ¡rio.

## ConsideraÃ§Ãµes para Vercel + Next.js
- Preferir verificaÃ§Ã£o de sessÃ£o no servidor (Server Components/Route Handlers/Server Actions).
- Evitar lÃ³gica de autorizaÃ§Ã£o apenas no cliente.
- VariÃ¡veis de segredo (chaves de sessÃ£o/auth) somente em ambiente seguro (`.env` local / Vercel env), nunca no repositÃ³rio.

## PendÃªncias de decisÃ£o (implementaÃ§Ã£o)
- Biblioteca de auth (ex.: Auth.js/NextAuth ou implementaÃ§Ã£o prÃ³pria simples) â€” definir na tarefa de implementaÃ§Ã£o.
- EstratÃ©gia de sessÃ£o (JWT vs sessÃ£o em banco).
- PolÃ­tica de expiraÃ§Ã£o de sessÃ£o e bloqueio apÃ³s tentativas falhas.
