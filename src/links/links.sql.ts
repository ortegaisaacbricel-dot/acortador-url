import { randomBytes } from 'node:crypto';
import type { Pool } from '../shared/db.ts';
import type { CreateLinkInput, Link, LinkStatus, UpdateLinkInput } from './links.model.ts';

type LinkRow = {
  id: number;
  user_id: number;
  original_url: string;
  short_code: string;
  title: string;
  status: LinkStatus;
  clicks_count: number;
  expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

const COLUMNS =
  'id, user_id, original_url, short_code, title, status, clicks_count, expires_at, created_at, updated_at';

function toLink(row: LinkRow): Link {
  return {
    id: row.id,
    userId: row.user_id,
    originalUrl: row.original_url,
    shortCode: row.short_code,
    title: row.title,
    status: row.status,
    clicksCount: row.clicks_count,
    expiresAt: row.expires_at ? row.expires_at.toISOString() : null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function generateShortCode(): string {
  return randomBytes(6).toString('base64url').slice(0, 7);
}

export function createLinksRepository(pool: Pool) {
  return {
    async list(): Promise<Link[]> {
      const { rows } = await pool.query<LinkRow>(
        `SELECT ${COLUMNS} FROM links ORDER BY created_at DESC, id DESC LIMIT 500`,
      );
      return rows.map(toLink);
    },

    async findById(id: number): Promise<Link | null> {
      const { rows } = await pool.query<LinkRow>(
        `SELECT ${COLUMNS} FROM links WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toLink(row) : null;
    },

    async findByShortCode(shortCode: string): Promise<Link | null> {
      const { rows } = await pool.query<LinkRow>(
        `SELECT ${COLUMNS} FROM links WHERE short_code = $1`,
        [shortCode],
      );
      const row = rows[0];
      return row ? toLink(row) : null;
    },

    async create(input: CreateLinkInput): Promise<Link> {
      const userId = input.userId ?? 1;
      const shortCode = input.shortCode ?? generateShortCode();
      const { rows } = await pool.query<LinkRow>(
        `INSERT INTO links (user_id, original_url, short_code, title, status, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${COLUMNS}`,
        [userId, input.originalUrl, shortCode, input.title, input.status, input.expiresAt ?? null],
      );
      return toLink(rows[0]!);
    },

    async update(id: number, input: UpdateLinkInput): Promise<Link | null> {
      const sets: string[] = [];
      const values: unknown[] = [id];

      if (input.originalUrl !== undefined) {
        values.push(input.originalUrl);
        sets.push(`original_url = $${values.length}`);
      }
      if (input.shortCode !== undefined) {
        values.push(input.shortCode);
        sets.push(`short_code = $${values.length}`);
      }
      if (input.title !== undefined) {
        values.push(input.title);
        sets.push(`title = $${values.length}`);
      }
      if (input.status !== undefined) {
        values.push(input.status);
        sets.push(`status = $${values.length}`);
      }
      if (input.expiresAt !== undefined) {
        values.push(input.expiresAt);
        sets.push(`expires_at = $${values.length}`);
      }

      sets.push('updated_at = now()');

      const { rows } = await pool.query<LinkRow>(
        `UPDATE links SET ${sets.join(', ')} WHERE id = $1 RETURNING ${COLUMNS}`,
        values,
      );
      const row = rows[0];
      return row ? toLink(row) : null;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM links WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

export type LinksRepository = ReturnType<typeof createLinksRepository>;
