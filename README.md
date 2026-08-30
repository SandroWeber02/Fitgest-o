# SaasFit MVP

Monólito modular multi-tenant para gerenciamento de academias. O workspace contém uma API REST Fastify/Prisma e uma aplicação Next.js responsiva.

## Stack

- Next.js 16, React e TypeScript
- Node.js, Fastify e Zod
- PostgreSQL 16 e Prisma ORM
- JWT em cookies HttpOnly, refresh token rotacionável e Argon2id
- Vitest, ESLint e TypeScript estrito

## Executar localmente

```bash
cp .env.example apps/api/.env
docker compose up -d postgres
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:3333
- Health check: http://localhost:3333/health

Credenciais do seed de desenvolvimento:

```text
Academia: strongfit
Administrador: admin
Aluno: aluno
Senha: ChangeMe123!
```

Altere `SEED_ADMIN_PASSWORD` para usar outra senha. O seed é bloqueado quando `NODE_ENV=production`.

## Comandos de qualidade

```bash
npm run typecheck
npm run lint
npm test
npm run db:validate
npm run build
```

Os testes de integração dependem do PostgreSQL local e criam uma academia temporária para verificar que listagem e consulta por UUID não vazam dados entre tenants.

## Isolamento multi-tenant

- O tenant é extraído exclusivamente do JWT autenticado.
- Rotas operacionais não aceitam `academiaId` como fonte de autoridade.
- Leituras e alterações combinam `id + academiaId`.
- Alunos usam endpoints `/meu/*`, sem receber um `alunoId` selecionável.
- `SUPER_ADMIN` não pode acessar as rotas internas das academias.
- Constraints e foreign keys compostas impedem relacionamentos entre registros de academias diferentes.
- Índices começam por `academiaId` nas consultas operacionais mais importantes.
- Constraints SQL validam papéis, valores positivos, datas e horários.

Ao adicionar qualquer consulta de tenant, crie também um teste com duas academias. Uma consulta operacional sem `academiaId` deve ser tratada como falha de segurança.

## Módulos implementados

- Academias e administração do SaaS
- Autenticação, usuários, perfis e permissões simples
- Alunos e funcionários
- Planos, matrículas e geração de mensalidades
- Registro e cancelamento de mensalidades
- Exercícios globais/customizados e fichas de treino A/B/C
- Aulas coletivas e horários
- Despesas, outras receitas e dashboard financeiro
- Dashboard administrativo
- Área do aluno: perfil, plano, mensalidades, treino e aulas

Gateway de pagamento, reservas de aula, uploads, notificações, catraca e demais integrações permanecem fora do MVP.
