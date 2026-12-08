import { describe, expect, it } from 'vitest';
import { createLinksRepository } from '../../src/links/links.sql.ts';
import type { Pool } from '../../src/shared/db.ts';

type CapturedQuery = {
  text: string;
  values: unknown[];
};

function createFakePool(rows: unknown[] = [], rowCount = rows.length) {
  const queries: CapturedQuery[] = [];
  const pool = {
    async query(text: string, values: unknown[] = []) {
      queries.push({ text, values });
      return { rows, rowCount };
    },
  } as unknown as Pool;
  return { pool, queries };
}

const sampleRow = {
  id: 1,
  user_id: 1,
  original_url: 'https://cortolink.dev/docs',
  short_code: 'docs26',
  title: 'Documentación',
  status: 'activo' as const,
  clicks_count: 0,
  expires_at: null,
  created_at: new Date('2026-12-08T00:00:00.000Z'),
  updated_at: new Date('2026-12-08T00:00:00.000Z'),
};

describe('Repositorio SQL de links', () => {
  it('usa SQL parametrizado al crear y convierte filas a camelCase', async () => {
    const { pool, queries } = createFakePool([sampleRow]);
    const repo = createLinksRepository(pool);

    const created = await repo.create({
      originalUrl: 'https://cortolink.dev/docs',
      title: 'Documentación',
      shortCode: 'docs26',
      status: 'activo',
      tagIds: [],
    });

    expect(created).toEqual({
      id: 1,
      userId: 1,
      originalUrl: 'https://cortolink.dev/docs',
      shortCode: 'docs26',
      title: 'Documentación',
      status: 'activo',
      clicksCount: 0,
      expiresAt: null,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
    });
    expect(queries[0]!.text).toContain('VALUES ($1, $2, $3, $4, $5, $6)');
    expect(queries[0]!.values).toEqual([
      1,
      'https://cortolink.dev/docs',
      'docs26',
      'Documentación',
      'activo',
      null,
    ]);
  });

  it('construye UPDATE parametrizado solo con los campos enviados', async () => {
    const { pool, queries } = createFakePool([{ ...sampleRow, status: 'pausado' as const }]);
    const repo = createLinksRepository(pool);

    const updated = await repo.update(1, { status: 'pausado' });

    expect(updated?.status).toBe('pausado');
    expect(queries[0]!.text).toContain('SET status = $2, updated_at = now() WHERE id = $1');
    expect(queries[0]!.values).toEqual([1, 'pausado']);
  });

  it('devuelve null en findById cuando no hay fila y booleano en remove', async () => {
    const empty = createFakePool([], 0);
    const repoEmpty = createLinksRepository(empty.pool);
    expect(await repoEmpty.findById(99)).toBeNull();
    expect(await repoEmpty.remove(99)).toBe(false);

    const deleted = createFakePool([], 1);
    const repoDeleted = createLinksRepository(deleted.pool);
    expect(await repoDeleted.remove(1)).toBe(true);
  });
});
