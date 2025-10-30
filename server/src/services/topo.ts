import { Step } from '../../shared/types';

/**
 * Topological sort for step dependencies
 * Throws error if cycle is detected
 */
export function topoSort(steps: Step[]): Step[] {
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const result: Step[] = [];
  
  function visit(stepId: string): void {
    if (visiting.has(stepId)) {
      throw new Error(`Circular dependency detected involving step: ${stepId}`);
    }
    
    if (visited.has(stepId)) {
      return;
    }
    
    visiting.add(stepId);
    
    const step = steps.find(s => s.id === stepId);
    if (!step) {
      throw new Error(`Step not found: ${stepId}`);
    }
    
    // Visit all dependencies first
    for (const depId of step.dependsOn) {
      visit(depId);
    }
    
    visiting.delete(stepId);
    visited.add(stepId);
    result.push(step);
  }
  
  // Visit all steps
  for (const step of steps) {
    if (!visited.has(step.id)) {
      visit(step.id);
    }
  }
  
  return result;
}
