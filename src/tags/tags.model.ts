import { z } from 'zod';

export const HexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'El color debe tener formato hexadecimal #RRGGBB');

export const CreateTagInput = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(50, 'Máximo 50 caracteres'),
  color: HexColorSchema.default('#2563eb'),
  userId: z.number().int().positive().optional(),
});

export type CreateTagInput = z.infer<typeof CreateTagInput>;

export const UpdateTagInput = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio').max(50, 'Máximo 50 caracteres').optional(),
    color: HexColorSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Debe enviar al menos un campo para actualizar');

export type UpdateTagInput = z.infer<typeof UpdateTagInput>;

export const AssignTagInput = z.object({
  linkId: z.number().int().positive(),
  tagId: z.number().int().positive(),
});

export type AssignTagInput = z.infer<typeof AssignTagInput>;

export type Tag = {
  id: number;
  userId: number;
  name: string;
  color: string;
  createdAt: string;
};

export type LinkTag = {
  linkId: number;
  tagId: number;
  assignedAt: string;
};
