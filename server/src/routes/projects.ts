import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db';
import { Step } from '../../shared/types';

const router: Router = Router();

const createProjectSchema = z.object({
  title: z.string().min(1),
  context: z.object({
    category: z.enum(['paint', 'laminate', 'bathroom']),
    area_m2: z.number().optional(),
    interior: z.boolean().optional(),
    substrate: z.string().optional(),
    ceiling: z.boolean().optional(),
    has_old_paint: z.boolean().optional(),
  }),
  plan: z.object({
    steps: z.array(z.any()),
    totals: z.object({
      durationH: z.number(),
      cost: z.number(),
    }),
  }),
});

// POST /api/projects - Create a new project
router.post('/', async (req, res) => {
  try {
    const { title, context, plan } = createProjectSchema.parse(req.body);
    
    // Insert project
    const projectResult = await query(
      'INSERT INTO projects (title, context) VALUES ($1, $2) RETURNING id, title, context, created_at',
      [title, JSON.stringify(context)]
    );
    
    const project = projectResult.rows[0];
    
    // Insert steps
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i] as Step;
      await query(
        `INSERT INTO steps (id, project_id, title, description, depends_on, skill_level, mode, materials, tools, estimates, checks, metadata, order_index)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          step.id,
          project.id,
          step.title,
          step.description || null,
          step.dependsOn,
          step.skillLevel || null,
          step.mode || null,
          step.materials ? JSON.stringify(step.materials) : null,
          step.tools ? JSON.stringify(step.tools) : null,
          step.estimates ? JSON.stringify(step.estimates) : null,
          step.checks ? JSON.stringify(step.checks) : null,
          step.metadata ? JSON.stringify(step.metadata) : null,
          i
        ]
      );
    }
    
    res.status(201).json({
      id: project.id,
      title: project.title,
      context: project.context,
      created_at: project.created_at
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid input', details: error.errors });
      return;
    }
    
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// GET /api/projects/:id - Get a project with its steps
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get project
    const projectResult = await query(
      'SELECT id, title, context, created_at FROM projects WHERE id = $1',
      [id]
    );
    
    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    
    const project = projectResult.rows[0];
    
    // Get steps ordered by order_index
    const stepsResult = await query(
      `SELECT id, title, description, depends_on, skill_level, mode, materials, tools, estimates, checks, metadata
       FROM steps 
       WHERE project_id = $1 
       ORDER BY order_index`,
      [id]
    );
    
    const steps = stepsResult.rows.map((row: any) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      dependsOn: row.depends_on || [],
      skillLevel: row.skill_level,
      mode: row.mode,
      materials: row.materials,
      tools: row.tools,
      estimates: row.estimates,
      checks: row.checks,
      metadata: row.metadata,
    }));
    
    res.json({
      ...project,
      steps
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to get project' });
  }
});

export default router;
