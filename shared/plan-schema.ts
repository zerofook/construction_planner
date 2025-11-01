import { z } from "zod";

export const StepZ = z.object({
  id: z.string().min(1),
  title: z.string().min(3),
  description: z.string().optional(),
  dependsOn: z.array(z.string()).default([]),
  skillLevel: z.enum(['basic','intermediate','expert']).optional(),
  mode: z.enum(['DIY','PRO','EITHER']).optional(),
  materials: z.array(z.object({ name: z.string(), unit: z.string().optional(), qty: z.number().optional() })).optional(),
  tools: z.array(z.object({ name: z.string() })).optional(),
  estimates: z.object({ durationH: z.number().optional(), cost: z.number().optional() }).partial().optional(),
  checks: z.array(z.string()).optional(),
  rationale: z.string().min(5),
  risks: z.array(z.string()).default([]),
  confidence: z.number().min(0).max(1),
  origin: z.enum(['template','llm_add','llm_adjust']).default('template'),
  citations: z.array(z.object({
    id: z.string(),           // kb entry id or path
    title: z.string(),        // kb entry title
  })).default([]),
});

export const PlanZ = z.object({
  steps: z.array(StepZ).min(1),
  notes: z.array(z.string()).default([]),
});

export type Plan = z.infer<typeof PlanZ>;
export type Step = z.infer<typeof StepZ>;

