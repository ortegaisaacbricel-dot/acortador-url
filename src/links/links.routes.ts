import { Router } from 'express';
import { z } from 'zod';
import { CreateLinkInput, UpdateLinkInput } from './links.model.ts';
import type { LinksRepository } from './links.sql.ts';

const IdParam = z.coerce.number().int().positive();

export function createLinksRouter(links: LinksRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await links.list());
  });

  router.get('/:id', async (req, res) => {
    const link = await links.findById(IdParam.parse(req.params.id));
    if (!link) {
      res.status(404).json({ error: 'Enlace no encontrado' });
      return;
    }
    res.json(link);
  });

  router.post('/', async (req, res) => {
    const input = CreateLinkInput.parse(req.body);
    res.status(201).json(await links.create(input));
  });

  router.patch('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const input = UpdateLinkInput.parse(req.body);
    const link = await links.update(id, input);
    if (!link) {
      res.status(404).json({ error: 'Enlace no encontrado' });
      return;
    }
    res.json(link);
  });

  router.put('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const input = UpdateLinkInput.parse(req.body);
    const link = await links.update(id, input);
    if (!link) {
      res.status(404).json({ error: 'Enlace no encontrado' });
      return;
    }
    res.json(link);
  });

  router.delete('/:id', async (req, res) => {
    const removed = await links.remove(IdParam.parse(req.params.id));
    res.status(removed ? 204 : 404).end();
  });

  return router;
}
