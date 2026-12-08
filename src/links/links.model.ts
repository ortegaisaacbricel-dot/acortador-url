import { z } from 'zod';
import type { Tag } from '../tags/tags.model.ts';

export const LinkStatusSchema = z.enum(['activo', 'pausado', 'expirado']);

export type LinkStatus = z.infer<typeof LinkStatusSchema>;

export const HttpUrlSchema = z
  .string()
  .trim()
  .regex(/^https?:\/\/.+/, 'La URL debe comenzar con http:// o https://')
  .refine((value) => URL.canParse(value), 'La URL no tiene un formato válido');

export const ShortCodeSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{3,32}$/, 'El código corto debe tener entre 3 y 32 caracteres válidos');

export const CreateLinkInput = z.object({
  originalUrl: HttpUrlSchema,
  title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),
  shortCode: ShortCodeSchema.optional(),
  status: LinkStatusSchema.default('activo'),
  expiresAt: z.iso.datetime().nullable().optional(),
  userId: z.number().int().positive().optional(),
  tagIds: z.array(z.number().int().positive()).default([]),
});

export type CreateLinkInput = z.infer<typeof CreateLinkInput>;

export const UpdateLinkInput = z
  .object({
    originalUrl: HttpUrlSchema.optional(),
    title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres').optional(),
    shortCode: ShortCodeSchema.optional(),
    status: LinkStatusSchema.optional(),
    expiresAt: z.iso.datetime().nullable().optional(),
    tagIds: z.array(z.number().int().positive()).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Debe enviar al menos un campo para actualizar');

export type UpdateLinkInput = z.infer<typeof UpdateLinkInput>;

export type Link = {
  id: number;
  userId: number;
  originalUrl: string;
  shortCode: string;
  title: string;
  status: LinkStatus;
  clicksCount: number;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LinkWithTags = Link & {
  tags: Tag[];
};
