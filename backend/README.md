# TechLead OS — backend (E1)

API da E1 (acesso e catálogos) em Spring Boot 3.5 / Java 17, com PostgreSQL,
JPA/Hibernate e Flyway. O build do Vite (`frontend/dist/`) é copiado
automaticamente para `BOOT-INF/classes/static/` na fase `prepare-package`,
gerando um único artefato executável. Rotas não-`/api` sem arquivo estático são
encaminhadas para `index.html`; rotas `/api/**` continuam em JSON (401 sem sessão,
404 quando inexistentes).

## Build e testes

```bash
cd frontend && npm ci && npm run build
cd ../backend
mvn -q test       # unitários, MockMvc, Tomcat (cookie) e PostgreSQL via Testcontainers
mvn -q package    # gera o jar executável em target/
```

`mvn test` inclui um teste que falha com mensagem clara se
`frontend/dist/index.html` não existir. O teste de integração com PostgreSQL usa
Testcontainers e exige Docker disponível; as pendências são inseridas direto no
banco, sem rotas de entrega na E1 (decisão 27).

## Configuração por ambiente

| Variável | Uso | Padrão local |
|---|---|---|
| `DB_URL` | JDBC do PostgreSQL | `jdbc:postgresql://localhost:5432/techlead_os` |
| `DB_USER` | usuário do banco | `techlead` |
| `DB_PASSWORD` | senha do banco | vazia |
| `TECHLEAD_TIMEZONE` | timezone IANA único da instalação | `America/Sao_Paulo` |
| `SESSION_SECURE` | flag `Secure` do cookie de sessão | `true` (use `false` somente em HTTP local) |

O cookie é `TECHLEAD_SESSION`, `HttpOnly`, `SameSite=Strict`, `Path=/`, sem
`Max-Age`/`Expires` e com rotação do id na autenticação. Não há CSRF, cadastro
público, "lembrar-me" nem recuperação de senha.

## Conta inicial

O Flyway aplica `V1__create_e1_schema.sql` na subida. A conta única deve ser
criada por insert direto no banco, conforme
`src/main/docs/bootstrap-user.sql.example` (placeholder de hash — nunca
armazene senha em texto puro nem comite um hash real).

## Escopo da E1

Rotas: `/api/auth/{login,logout,me}`, `/api/projects` e `/api/assignees`
(inclusive `archive`, `reactivate` e `inactivate`). A tabela `delivery` existe
apenas para contar pendências; não há rotas de entrega nesta etapa.
