import { Router } from 'express';
import { z } from 'zod';
import { generatePlan } from '../services/generator';
import { ProjectContext } from '../../shared/types';

const router: Router = Router();

const generateSchema = z.object({
  category: z.enum(['paint', 'laminate', 'bathroom']),
  area_m2: z.number().optional(),
  interior: z.boolean().optional(),
  substrate: z.string().optional(),
  ceiling: z.boolean().optional(),
  has_old_paint: z.boolean().optional(),
});

router.post('/', async (req, res) => {
  try {
    const parsedContext = generateSchema.parse(req.body);
    const context: ProjectContext = {
      category: parsedContext.category,
      area_m2: parsedContext.area_m2 ?? undefined,
      interior: parsedContext.interior ?? undefined,
      substrate: parsedContext.substrate ?? undefined,
      ceiling: parsedContext.ceiling ?? undefined,
      has_old_paint: parsedContext.has_old_paint ?? undefined,
    };
    const plan = await generatePlan(context);
    res.json(plan);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.errors });
      return;
    }
    
    console.error('Generate plan error:', error);
    res.status(500).json({ error: 'Failed to generate plan' });
  }
});

export default router;
