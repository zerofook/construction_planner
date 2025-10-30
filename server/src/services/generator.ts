import { ProjectContext, Template, Step, GeneratedPlan } from '../../shared/types';
import { getTemplates } from './templates';
import { evalExpr } from './eval';
import { topoSort } from './topo';
import { v4 as uuidv4 } from 'uuid';

/**
 * Check if a template matches the given context
 */
function matches(rule: Record<string, any>, context: ProjectContext): boolean {
  for (const [key, value] of Object.entries(rule)) {
    const contextValue = (context as any)[key];
    
    if (Array.isArray(value)) {
      // Array "includes" check
      if (!value.includes(contextValue)) {
        return false;
      }
    } else if (typeof value === 'boolean') {
      // Boolean equality
      if (contextValue !== value) {
        return false;
      }
    } else {
      // Exact equality
      if (contextValue !== value) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Expand template steps with computed values
 */
function expandSteps(template: Template, context: ProjectContext): Step[] {
  const expandedSteps: Step[] = [];
  const idMapping: Record<string, string> = {}; // Map original IDs to UUIDs
  
  // First pass: create ID mapping
  for (let i = 0; i < template.steps.length; i++) {
    const step = template.steps[i];
    if (!step) continue;
    idMapping[step.id] = uuidv4();
  }
  
  // Second pass: create expanded steps with UUIDs and mapped dependencies
  for (let i = 0; i < template.steps.length; i++) {
    const step = template.steps[i];
    if (!step) continue;
    
    const expandedStep: Step = {
      id: idMapping[step.id] || uuidv4(), // Use mapped UUID or generate new one
      title: step.title,
      description: step.description ?? undefined,
      dependsOn: (step.dependsOn || []).map(depId => {
        const mappedId = idMapping[depId];
        return mappedId ? mappedId : depId;
      }), // Map dependency IDs
      skillLevel: step.skillLevel ?? undefined,
      mode: step.mode ?? undefined,
      materials: step.materials ?? undefined,
      tools: step.tools ?? undefined,
      estimates: step.estimates ?? undefined,
      checks: step.checks ?? undefined,
      metadata: step.metadata ?? undefined,
      areaId: step.areaId ?? undefined,
    };
    
    // Expand materials with computed quantities
    if (step.materials) {
      expandedStep.materials = step.materials.map(material => {
        const expandedMaterial = { ...material };
        
        if (material.qtyExpr && context.area_m2 !== undefined) {
          try {
            expandedMaterial.qty = evalExpr(material.qtyExpr, { area_m2: context.area_m2 });
            delete expandedMaterial.qtyExpr;
          } catch (error) {
            console.warn(`Failed to evaluate material quantity expression: ${material.qtyExpr}`, error);
          }
        }
        
        return expandedMaterial;
      });
    }
    
    // Expand estimates with computed values
    if (step.estimates) {
      expandedStep.estimates = { ...step.estimates };
      
      if (typeof step.estimates.durationH === 'string' && context.area_m2 !== undefined) {
        try {
          expandedStep.estimates.durationH = evalExpr(step.estimates.durationH, { area_m2: context.area_m2 });
        } catch (error) {
          console.warn(`Failed to evaluate duration expression: ${step.estimates.durationH}`, error);
        }
      }
      
      if (typeof step.estimates.cost === 'string' && context.area_m2 !== undefined) {
        try {
          expandedStep.estimates.cost = evalExpr(step.estimates.cost, { area_m2: context.area_m2 });
        } catch (error) {
          console.warn(`Failed to evaluate cost expression: ${step.estimates.cost}`, error);
        }
      }
    }
    
    expandedSteps.push(expandedStep);
  }
  
  return expandedSteps;
}

/**
 * Generate a project plan from context
 */
export async function generatePlan(context: ProjectContext): Promise<GeneratedPlan> {
  const templates = await getTemplates();
  console.log('Available templates:', templates.map(t => ({ id: t.id, appliesIf: t.appliesIf })));
  console.log('Context:', context);
  
  // Find matching templates
  const matchingTemplates = templates.filter(template => {
    const matchesTemplate = matches(template.appliesIf, context);
    console.log(`Template ${template.id} matches:`, matchesTemplate, 'appliesIf:', template.appliesIf);
    return matchesTemplate;
  });
  
  if (matchingTemplates.length === 0) {
    throw new Error('No templates match the given context');
  }
  
  // Use the first matching template
  const template = matchingTemplates[0];
  if (!template) {
    throw new Error('No templates match the given context');
  }
  
  // Expand steps with computed values
  const expandedSteps = expandSteps(template, context);
  
  // Topological sort to ensure proper order
  const sortedSteps = topoSort(expandedSteps);
  
  // Calculate totals
  const totals = {
    durationH: 0,
    cost: 0
  };
  
  for (const step of sortedSteps) {
    if (step.estimates?.durationH && typeof step.estimates.durationH === 'number') {
      totals.durationH += step.estimates.durationH;
    }
    if (step.estimates?.cost && typeof step.estimates.cost === 'number') {
      totals.cost += step.estimates.cost;
    }
  }
  
  return {
    steps: sortedSteps,
    totals
  };
}
