import argon2 from 'argon2';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/core/database/prisma.js';

const suffix = `${Date.now()}`;
const otherSlug = `isolamento-${suffix}`;
let otherAcademiaId = '';
const app = await buildApp();

beforeAll(async () => {
  const other = await prisma.academia.create({ data: { slug: otherSlug, nome: 'Academia Isolada', nomeFantasia: 'Academia Isolada', email: `isolada-${suffix}@test.local` } });
  otherAcademiaId = other.id;
  await prisma.aluno.create({ data: { academiaId: other.id, nome: `ALUNO-NAO-PODE-VAZAR-${suffix}` } });
  await prisma.usuario.create({ data: { academiaId: other.id, nome: 'Outro admin', username: 'admin', passwordHash: await argon2.hash('ChangeMe123!'), role: 'ADMIN_ACADEMIA' } });
});

afterAll(async () => {
  await prisma.usuario.deleteMany({ where: { academiaId: otherAcademiaId } });
  await prisma.aluno.deleteMany({ where: { academiaId: otherAcademiaId } });
  await prisma.academia.deleteMany({ where: { id: otherAcademiaId } });
  await app.close();
  await prisma.$disconnect();
});

describe('isolamento multi-tenant', () => {
  it('não lista alunos pertencentes a outra academia', async () => {
    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { academia: 'strongfit', username: 'admin', senha: 'ChangeMe123!' } });
    expect(login.statusCode).toBe(200);
    const { accessToken } = login.json<{ accessToken: string }>();
    const response = await app.inject({ method: 'GET', url: '/api/v1/alunos?pageSize=100', headers: { authorization: `Bearer ${accessToken}` } });
    expect(response.statusCode).toBe(200);
    const names = response.json<{ data: { nome: string }[] }>().data.map((student) => student.nome);
    expect(names).not.toContain(`ALUNO-NAO-PODE-VAZAR-${suffix}`);
  });

  it('não consulta um aluno de outra academia por UUID', async () => {
    const foreign = await prisma.aluno.findFirstOrThrow({ where: { academiaId: otherAcademiaId } });
    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { academia: 'strongfit', username: 'admin', senha: 'ChangeMe123!' } });
    const { accessToken } = login.json<{ accessToken: string }>();
    const response = await app.inject({ method: 'GET', url: `/api/v1/alunos/${foreign.id}`, headers: { authorization: `Bearer ${accessToken}` } });
    expect(response.statusCode).toBe(404);
  });
});
