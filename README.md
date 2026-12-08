<p align="center"><img src="./assets/banner.svg" alt="Sustema Hospital API — Healthcare Backend" width="100%" /></p>

<div align="center">

# Sustema Hospital API

**API REST para gestão hospitalar com controle de acesso por papéis (RBAC), Prisma ORM, PostgreSQL e documentação OpenAPI/Swagger.**

[![CI](https://github.com/JorgeBublitz/sustema-hospital-api/actions/workflows/ci.yml/badge.svg)](https://github.com/JorgeBublitz/sustema-hospital-api/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=flat-square&logo=node.js&logoColor=white)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat-square&logo=zod&logoColor=white)](https://zod.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

[Visão Geral](#visão-geral) · [Funcionalidades](#funcionalidades) · [Arquitetura](#arquitetura) · [Endpoints](#principais-endpoints) · [Segurança](#segurança--qualidade) · [Como Rodar](#como-rodar)

</div>

---

## Visão Geral

A **Sustema Hospital API** é uma API REST construída com Node.js, Express 5, TypeScript, Prisma e PostgreSQL para gerenciar a operação de um hospital: usuários, médicos, enfermeiros, secretários, pacientes e agendamentos clínicos, com autenticação JWT, autorização granular por perfil (`ADMIN`, `SECRETARY`, `DOCTOR`, `NURSE`) e documentação interativa via Swagger UI.

## Funcionalidades

- **Autenticação e Perfil:** login com JWT (`POST /api/auth/login`) e consulta do usuário autenticado com seus vínculos profissionais (`GET /api/auth/me`).
- **Controle de Acesso por Papéis (RBAC):**
  - `ADMIN`: gestão completa de usuários, médicos, enfermeiros, secretários, pacientes e agendamentos.
  - `SECRETARY`: leitura de equipes e escrita em pacientes e agendamentos.
  - `DOCTOR` e `NURSE`: leitura autenticada dos recursos hospitalares.
- **Domínio Hospitalar Modelado em PostgreSQL:** registros únicos de CRM/UF para médicos, COREN/UF e nível profissional para enfermeiros, CPF/e-mail/telefone para pacientes, departamentos (`EMERGENCY`, `SURGERY`, `ICU`, `WARD`) e relacionamentos N:N entre agendamentos, médicos e enfermeiros.
- **Documentação OpenAPI:** especificação modular em YAML servida em `/api-docs` com Swagger UI.
- **Seed e Graceful Shutdown:** script de seed para popular o banco e encerramento limpo da conexão HTTP e do Prisma em `SIGINT`/`SIGTERM`.

## Arquitetura

```mermaid
flowchart LR
    Client["Cliente HTTP / Swagger UI"] --> App["Express 5\nHelmet · RateLimit · CORS · no-store"]
    App --> Routes["Routes (/api)\nauthenticate · authorize · validate (Zod)"]
    Routes --> Controllers["Controllers\n(CRUD + Auth)"]
    Controllers --> Services["Services\n(Regras de Negócio + Sanitize)"]
    Services --> Prisma["Prisma ORM"]
    Prisma --> DB[("PostgreSQL")]
```

```text
sustema-hospital-api/
├── .github/workflows/ci.yml      # Pipeline CI (Postgres 16, migrate diff, typecheck, lint, test, build)
├── prisma/
│   ├── schema.prisma             # Modelos User, Doctor, Nurse, Secretary, Patient, Appointment
│   └── migrations/               # Histórico versionado de migrations
├── src/
│   ├── config/                   # env.ts e swagger.ts
│   ├── controllers/              # auth, user, doctor, nurse, secretary, patient, appointment
│   ├── database/                 # prismaClient.ts
│   ├── docs/                     # Especificações *.swagger.yaml
│   ├── middlewares/              # auth.ts (JWT + RBAC), validate.ts (Zod), errorHandler.ts
│   ├── prisma/                   # seed.ts
│   ├── routes/                   # indexRoutes.ts e rotas por recurso
│   ├── schemas/                  # Schemas Zod por entidade e enums
│   ├── services/                 # Lógica de negócio e acesso ao Prisma
│   └── utils/                    # http-error.ts, sanitize.util.ts (removePasswordDeep)
├── tests/                        # Testes de integração (Vitest + Supertest)
├── Dockerfile
└── docker-compose.yml            # PostgreSQL 17 + API
```

## Principais Endpoints

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Público | Health check da API (`{ "status": "ok" }`) |
| `GET` | `/api-docs` | Público | Documentação interativa Swagger UI |
| `POST` | `/api/auth/login` | Público | Autentica usuário e retorna token JWT |
| `GET` | `/api/auth/me` | Autenticado | Retorna perfil do usuário autenticado |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/user` e `/api/user/:id` | `ADMIN` | CRUD completo de usuários |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/doctor` e `/api/doctor/:id` | Leitura: Autenticado · Escrita: `ADMIN` | CRUD de médicos |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/nurse` e `/api/nurse/:id` | Leitura: Autenticado · Escrita: `ADMIN` | CRUD de enfermeiros |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/secretary` e `/api/secretary/:id` | Leitura: Autenticado · Escrita: `ADMIN` | CRUD de secretários |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/pacient` e `/api/pacient/:id` | Leitura: Autenticado · Escrita: `ADMIN`, `SECRETARY` | CRUD de pacientes |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/appointment` e `/api/appointment/:id` | Leitura: Autenticado · Escrita: `ADMIN`, `SECRETARY` | CRUD de agendamentos |

## Segurança & Qualidade

- **JWT com Algoritmo Restrito (`HS256`):** `jwt.verify` restringe explicitamente `algorithms: ["HS256"]` e confirma a existência do usuário no banco a cada requisição autenticada.
- **Hash e Sanitização de Senhas:** senhas protegidas com `bcrypt` e removidas das respostas por meio de `removePasswordDeep`. Mensagens genéricas de erro no login evitam enumeração de e-mails.
- **Rate Limiting em Dois Níveis:** limite global de `100 req / 15 min` em `/api` e limite estrito de `10 req / 1 min` em `/api/auth/login`.
- **Hardening HTTP:** `helmet()`, limite de payload de `100kb` (`express.json` e `urlencoded`), `Cache-Control: no-store` em `/api` e CORS restrito a `CORS_ORIGIN` em produção.
- **Validação com Zod v4:** validação de `body` e `params` (`idParamSchema`) via middleware dedicado antes dos controllers.
- **Testes e CI:** testes de integração com Vitest + Supertest executados no GitHub Actions com PostgreSQL 16, verificação de consistência de migrations (`prisma migrate diff`), `typecheck`, `lint` e `build`.

## Como Rodar

### Com Docker Compose (recomendado)

```bash
docker compose up --build
```

A API sobe em `http://localhost:3000` e o Swagger UI em `http://localhost:3000/api-docs`.

### Execução Local

```bash
cp .env.example .env
# Configure DATABASE_URL e JWT_SECRET no arquivo .env

npm install
npx prisma generate
npx prisma migrate deploy
npm run seed   # opcional: popula dados iniciais
npm run dev
```

### Scripts úteis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor em desenvolvimento (`nodemon` + `ts-node`) |
| `npm test` | Executa a suíte de testes (`vitest run`) |
| `npm run typecheck` | Validação de tipos TypeScript (`tsc --noEmit`) |
| `npm run lint` | Verificação de lint com ESLint |
| `npm run build` | Compila o projeto para `dist/` |
| `npm start` | Executa a build compilada (`node dist/server.js`) |
| `npm run seed` | Executa o seed do Prisma (`src/prisma/seed.ts`) |

---

Desenvolvido por Jorge Bublitz

