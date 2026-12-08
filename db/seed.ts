import { fileURLToPath } from 'node:url';
import type { PoolClient } from 'pg';
import { createPool } from '../src/shared/db.ts';

type LinkStatus = 'activo' | 'pausado' | 'expirado';
type DeviceType = 'desktop' | 'mobile' | 'tablet' | 'bot';

export type SeedSummary = {
  users: number;
  tags: number;
  links: number;
  linkTags: number;
  clicks: number;
  total: number;
};

const USER_COUNT = 50;
const LINK_COUNT = 2_000;
const LINK_TAG_COUNT = 3_000;
const CLICK_COUNT = 6_000;
const BATCH_SIZE = 500;
const BASE_TIME_MS = Date.UTC(2026, 11, 1, 12, 0, 0);
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

const FIRST_NAMES = [
  'Ana', 'Carlos', 'María', 'Luis', 'Sofía', 'Diego', 'Valentina', 'Javier', 'Camila', 'Mateo',
] as const;

const LAST_NAMES = [
  'García', 'Mendoza', 'Rojas', 'Castillo', 'Herrera', 'Silva', 'Navarro', 'Paredes', 'Torres', 'Vega',
] as const;

const TAG_DEFINITIONS: readonly (readonly [string, string])[] = [
  ['marketing', '#2563eb'],
  ['redes-sociales', '#0ea5e9'],
  ['lanzamiento', '#7c3aed'],
  ['blog', '#16a34a'],
  ['youtube', '#dc2626'],
  ['instagram', '#db2777'],
  ['email', '#ea580c'],
  ['oferta', '#d97706'],
  ['soporte', '#0891b2'],
  ['documentacion', '#4f46e5'],
  ['evento', '#9333ea'],
  ['webinar', '#059669'],
  ['podcast', '#e11d48'],
  ['newsletter', '#ca8a04'],
  ['afiliados', '#0284c7'],
  ['black-friday', '#111827'],
  ['navidad', '#b91c1c'],
  ['universidad', '#1d4ed8'],
  ['portafolio', '#0d9488'],
  ['producto', '#4338ca'],
  ['prensa', '#6d28d9'],
  ['comunidad', '#15803d'],
  ['qr-impreso', '#334155'],
  ['whatsapp', '#22c55e'],
  ['linkedin', '#0369a1'],
  ['tiktok', '#be185d'],
  ['cursos', '#2563eb'],
  ['demo', '#7e22ce'],
  ['clientes', '#047857'],
  ['interno', '#475569'],
];

const DOMAINS = [
  'https://cortolink.dev/blog',
  'https://docs.cortolink.dev/guias',
  'https://tienda.ejemplo.com/productos',
  'https://academia.ejemplo.com/cursos',
  'https://eventos.ejemplo.com/registro',
  'https://noticias.ejemplo.com/articulos',
  'https://soporte.ejemplo.com/ayuda',
  'https://campanas.ejemplo.com/promo',
] as const;

const TITLE_PREFIXES = [
  'Campaña', 'Guía', 'Lanzamiento', 'Artículo', 'Webinar', 'Oferta', 'Recurso', 'Enlace',
] as const;

const REFERRERS: readonly (string | null)[] = [
  'https://google.com',
  'https://instagram.com',
  'https://x.com',
  'https://linkedin.com',
  'https://youtube.com',
  'https://whatsapp.com',
  null,
];

const USER_AGENTS: Record<DeviceType, string> = {
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  mobile: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
  tablet: 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Safari/604.1',
  bot: 'Mozilla/5.0 (compatible; CortoLinkPreviewBot/1.0; +https://cortolink.dev/bot)',
};

function createRng(seedValue: number): () => number {
  let state = seedValue >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]!;
}

function pickDevice(rng: () => number): DeviceType {
  const roll = rng();
  if (roll < 0.52) return 'mobile';
  if (roll < 0.87) return 'desktop';
  if (roll < 0.96) return 'tablet';
  return 'bot';
}

async function insertBatch(
  client: PoolClient,
  table: string,
  columns: readonly string[],
  rows: readonly (readonly unknown[])[],
  returningId = false,
): Promise<number[]> {
  const ids: number[] = [];
  const columnList = columns.join(', ');
  const suffix = returningId ? ' RETURNING id' : '';

  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const chunk = rows.slice(start, start + BATCH_SIZE);
    const values: unknown[] = [];
    const placeholders: string[] = [];

    for (const row of chunk) {
      const rowPlaceholders: string[] = [];
      for (let colIndex = 0; colIndex < columns.length; colIndex++) {
        values.push(row[colIndex]);
        rowPlaceholders.push(`$${values.length}`);
      }
      placeholders.push(`(${rowPlaceholders.join(', ')})`);
    }

    const sql = `INSERT INTO ${table} (${columnList}) VALUES ${placeholders.join(', ')}${suffix}`;
    const result = await client.query<{ id: number }>(sql, values);
    if (returningId) {
      for (const record of result.rows) {
        ids.push(record.id);
      }
    }
  }

  return ids;
}

export async function seed(databaseUrl: string): Promise<SeedSummary> {
  const rng = createRng(20261208);
  const pool = createPool(databaseUrl);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE clicks, link_tags, tags, links, users RESTART IDENTITY CASCADE');

    const userRows: (readonly unknown[])[] = [];
    for (let i = 0; i < USER_COUNT; i++) {
      const fullName = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length]}`;
      const email = `usuario${i + 1}@cortolink.dev`;
      const passwordHash = `$scrypt$n=16384$r=8$p=1$seed_salt_${i + 1}$seed_hash_${i + 1}`;
      const role = i < 2 ? 'admin' : 'user';
      const createdAt = new Date(BASE_TIME_MS - (180 - i) * DAY_MS);
      userRows.push([fullName, email, passwordHash, role, createdAt]);
    }

    const userIds = await insertBatch(
      client,
      'users',
      ['full_name', 'email', 'password_hash', 'role', 'created_at'],
      userRows,
      true,
    );

    const tagRows: (readonly unknown[])[] = TAG_DEFINITIONS.map(([name, color], index) => [
      userIds[index % userIds.length]!,
      name,
      color,
      new Date(BASE_TIME_MS - (150 - index) * DAY_MS),
    ]);

    const tagIds = await insertBatch(
      client,
      'tags',
      ['user_id', 'name', 'color', 'created_at'],
      tagRows,
      true,
    );

    const clickLinkIndexes: number[] = [];
    const clickCounts = new Array<number>(LINK_COUNT).fill(0);
    const popularPool = Math.max(1, Math.floor(LINK_COUNT * 0.1));

    for (let i = 0; i < CLICK_COUNT; i++) {
      const linkIndex = rng() < 0.5
        ? Math.floor(rng() * popularPool)
        : Math.floor(rng() * LINK_COUNT);
      clickLinkIndexes.push(linkIndex);
      clickCounts[linkIndex] = clickCounts[linkIndex]! + 1;
    }

    const linkCreatedAtMs: number[] = [];
    const linkRows: (readonly unknown[])[] = [];

    for (let i = 0; i < LINK_COUNT; i++) {
      const userId = userIds[Math.floor(rng() * userIds.length)]!;
      const domain = pick(DOMAINS, rng);
      const originalUrl = `${domain}/item-${i + 1}?utm_source=cortolink&utm_campaign=c${(i % 25) + 1}`;
      const shortCode = `cl${(10_000 + i).toString(36)}`;
      const title = `${pick(TITLE_PREFIXES, rng)} #${i + 1}`;
      const createdMs = BASE_TIME_MS - (Math.floor(rng() * 120) + 5) * DAY_MS;
      const updatedMs = createdMs + Math.floor(rng() * 48) * HOUR_MS;
      const statusRoll = rng();

      let status: LinkStatus;
      let expiresAt: Date | null = null;

      if (statusRoll < 0.78) {
        status = 'activo';
        if (rng() < 0.4) {
          expiresAt = new Date(createdMs + (150 + Math.floor(rng() * 90)) * DAY_MS);
        }
      } else if (statusRoll < 0.9) {
        status = 'pausado';
      } else {
        status = 'expirado';
        expiresAt = new Date(createdMs + (Math.floor(rng() * 3) + 1) * DAY_MS);
      }

      linkCreatedAtMs.push(createdMs);
      linkRows.push([
        userId,
        originalUrl,
        shortCode,
        title,
        status,
        clickCounts[i]!,
        expiresAt,
        new Date(createdMs),
        new Date(updatedMs),
      ]);
    }

    const linkIds = await insertBatch(
      client,
      'links',
      [
        'user_id',
        'original_url',
        'short_code',
        'title',
        'status',
        'clicks_count',
        'expires_at',
        'created_at',
        'updated_at',
      ],
      linkRows,
      true,
    );

    const linkTagRows: (readonly unknown[])[] = [];
    for (let i = 0; i < LINK_COUNT; i++) {
      const linkId = linkIds[i]!;
      const primaryTagIndex = Math.floor(rng() * tagIds.length);
      const assignedAt = new Date(linkCreatedAtMs[i]! + HOUR_MS);
      linkTagRows.push([linkId, tagIds[primaryTagIndex]!, assignedAt]);

      if (linkTagRows.length < LINK_TAG_COUNT && i < LINK_TAG_COUNT - LINK_COUNT) {
        const offset = Math.floor(rng() * (tagIds.length - 1)) + 1;
        const secondaryTagIndex = (primaryTagIndex + offset) % tagIds.length;
        linkTagRows.push([linkId, tagIds[secondaryTagIndex]!, assignedAt]);
      }
    }

    await insertBatch(client, 'link_tags', ['link_id', 'tag_id', 'assigned_at'], linkTagRows);

    const clickRows: (readonly unknown[])[] = [];
    for (let i = 0; i < CLICK_COUNT; i++) {
      const linkIndex = clickLinkIndexes[i]!;
      const linkId = linkIds[linkIndex]!;
      const deviceType = pickDevice(rng);
      const referrer = pick(REFERRERS, rng);
      const userAgent = USER_AGENTS[deviceType];
      const createdMs = linkCreatedAtMs[linkIndex]!;
      const spanMs = Math.max(HOUR_MS, BASE_TIME_MS - createdMs);
      const clickedAt = new Date(createdMs + Math.floor(rng() * spanMs));
      clickRows.push([linkId, referrer, userAgent, deviceType, clickedAt]);
    }

    await insertBatch(
      client,
      'clicks',
      ['link_id', 'referrer', 'user_agent', 'device_type', 'clicked_at'],
      clickRows,
    );

    await client.query('COMMIT');

    const summary: SeedSummary = {
      users: userRows.length,
      tags: tagRows.length,
      links: linkRows.length,
      linkTags: linkTagRows.length,
      clicks: clickRows.length,
      total: userRows.length + tagRows.length + linkRows.length + linkTagRows.length + clickRows.length,
    };
    return summary;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Falta DATABASE_URL. Copia .env.example a .env.');
    process.exit(1);
  }
  try {
    const summary = await seed(url);
    console.log(
      `Listo: ${summary.total.toLocaleString('es-VE')} registros cargados (` +
        `users=${summary.users}, tags=${summary.tags}, links=${summary.links}, ` +
        `link_tags=${summary.linkTags}, clicks=${summary.clicks}).`,
    );
  } catch (error) {
    console.error('No se pudieron cargar los datos:', (error as Error).message);
    process.exit(1);
  }
}
