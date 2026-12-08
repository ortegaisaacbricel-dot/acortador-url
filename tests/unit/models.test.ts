import { describe, expect, it } from 'vitest';
import { AnalyticsQueryInput, RecordClickInput } from '../../src/analytics/analytics.model.ts';
import { CreateLinkInput, UpdateLinkInput } from '../../src/links/links.model.ts';
import { AssignTagInput, CreateTagInput, UpdateTagInput } from '../../src/tags/tags.model.ts';

describe('Modelos compartidos de CortoLink', () => {
  it('valida la creación y actualización de enlaces', () => {
    const parsed = CreateLinkInput.parse({
      originalUrl: 'https://cortolink.dev/docs',
      title: 'Documentación',
      shortCode: 'docs-2026',
    });

    expect(parsed.status).toBe('activo');
    expect(parsed.tagIds).toEqual([]);
    expect(UpdateLinkInput.safeParse({ status: 'pausado' }).success).toBe(true);
    expect(UpdateLinkInput.safeParse({}).success).toBe(false);
    expect(
      CreateLinkInput.safeParse({
        originalUrl: 'ftp://invalid.example.com',
        title: 'Protocolo inválido',
      }).success,
    ).toBe(false);
  });

  it('valida etiquetas y asignaciones link-tag', () => {
    const tag = CreateTagInput.parse({ name: 'marketing' });

    expect(tag.color).toBe('#2563eb');
    expect(CreateTagInput.safeParse({ name: 'promo', color: 'azul' }).success).toBe(false);
    expect(UpdateTagInput.safeParse({}).success).toBe(false);
    expect(AssignTagInput.safeParse({ linkId: 1, tagId: 2 }).success).toBe(true);
  });

  it('valida eventos de clic y consultas de analítica', () => {
    const click = RecordClickInput.parse({ linkId: 10, referrer: 'https://google.com' });
    const query = AnalyticsQueryInput.parse({ linkId: '10' });

    expect(click.deviceType).toBe('desktop');
    expect(query).toEqual({ linkId: 10, period: '7d' });
    expect(RecordClickInput.safeParse({ linkId: 10, deviceType: 'smartwatch' }).success).toBe(false);
  });
});
