import { existsSync } from 'node:fs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

beforeEach(async () => {
  await pool.query('TRUNCATE clicks, link_tags, tags, links, users RESTART IDENTITY CASCADE');
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)`,
    ['Usuario Prueba', 'prueba@cortolink.dev', '$scrypt$test_hash', 'user'],
  );
});

afterAll(async () => {
  await pool.end();
});

describe('API /api/links', () => {
  it('GET /api/links devuelve lista vacía inicialmente', async () => {
    const res = await request(app).get('/api/links');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('POST /api/links crea un enlace y GET lo devuelve', async () => {
    const created = await request(app).post('/api/links').send({
      originalUrl: 'https://cortolink.dev/docs',
      title: 'Documentación oficial',
      shortCode: 'docs26',
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      userId: 1,
      originalUrl: 'https://cortolink.dev/docs',
      shortCode: 'docs26',
      title: 'Documentación oficial',
      status: 'activo',
      clicksCount: 0,
      expiresAt: null,
    });

    const list = await request(app).get('/api/links');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);

    const detail = await request(app).get('/api/links/1');
    expect(detail.status).toBe(200);
    expect(detail.body.shortCode).toBe('docs26');
  });

  it('POST /api/links genera shortCode automático cuando no se envía', async () => {
    const res = await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/articulo',
      title: 'Artículo de prueba',
    });

    expect(res.status).toBe(201);
    expect(res.body.shortCode).toMatch(/^[A-Za-z0-9_-]{3,32}$/);
  });

  it('POST /api/links rechaza datos inválidos con 400 y duplicados con 409', async () => {
    const invalid = await request(app).post('/api/links').send({
      originalUrl: 'ftp://ejemplo.com',
      title: '   ',
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error).toBe('Datos no válidos');

    await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/uno',
      title: 'Primero',
      shortCode: 'unico1',
    });

    const duplicate = await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/dos',
      title: 'Duplicado',
      shortCode: 'unico1',
    });
    expect(duplicate.status).toBe(409);
  });

  it('PATCH y PUT /api/links/:id actualizan el enlace existente', async () => {
    await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/original',
      title: 'Original',
      shortCode: 'orig1',
    });

    const patched = await request(app).patch('/api/links/1').send({
      status: 'pausado',
    });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({
      id: 1,
      title: 'Original',
      status: 'pausado',
    });

    const updated = await request(app).put('/api/links/1').send({
      originalUrl: 'https://ejemplo.com/nuevo',
      title: 'Editado',
      shortCode: 'edit1',
      status: 'activo',
    });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: 1,
      originalUrl: 'https://ejemplo.com/nuevo',
      title: 'Editado',
      shortCode: 'edit1',
      status: 'activo',
    });
  });

  it('DELETE /api/links/:id elimina el enlace y luego GET devuelve 404', async () => {
    await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/borrar',
      title: 'Temporal',
      shortCode: 'temp1',
    });

    expect((await request(app).delete('/api/links/1')).status).toBe(204);
    expect((await request(app).get('/api/links/1')).status).toBe(404);
    expect((await request(app).delete('/api/links/1')).status).toBe(404);
  });

  it('responde 400 para id inválido y 404 para recurso inexistente', async () => {
    expect((await request(app).get('/api/links/abc')).status).toBe(400);
    expect((await request(app).get('/api/links/999')).status).toBe(404);
    expect((await request(app).patch('/api/links/999').send({ title: 'No existe' })).status).toBe(404);
  });

  it('no permite inyección SQL en el título: se guarda como texto literal', async () => {
    const malicious = "x'); DROP TABLE links; --";
    const res = await request(app).post('/api/links').send({
      originalUrl: 'https://ejemplo.com/seguridad',
      title: malicious,
      shortCode: 'sec01',
    });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe(malicious);
    expect((await request(app).get('/api/links')).body).toHaveLength(1);
  });
});
