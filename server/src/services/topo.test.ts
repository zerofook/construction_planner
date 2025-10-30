import { describe, it, expect } from 'vitest';
import { topoSort } from './topo.js';
import { Step } from '../../shared/types.js';

describe('topoSort', () => {
  it('should sort steps in dependency order', () => {
    const steps: Step[] = [
      { id: 'step1', title: 'Step 1', dependsOn: [] },
      { id: 'step2', title: 'Step 2', dependsOn: ['step1'] },
      { id: 'step3', title: 'Step 3', dependsOn: ['step2'] },
    ];

    const sorted = topoSort(steps);
    expect(sorted.map(s => s.id)).toEqual(['step1', 'step2', 'step3']);
  });

  it('should handle parallel steps', () => {
    const steps: Step[] = [
      { id: 'step1', title: 'Step 1', dependsOn: [] },
      { id: 'step2', title: 'Step 2', dependsOn: ['step1'] },
      { id: 'step3', title: 'Step 3', dependsOn: ['step1'] },
      { id: 'step4', title: 'Step 4', dependsOn: ['step2', 'step3'] },
    ];

    const sorted = topoSort(steps);
    expect(sorted[0].id).toBe('step1');
    expect(sorted[3].id).toBe('step4');
    // step2 and step3 can be in any order
    const middleSteps = sorted.slice(1, 3).map(s => s.id);
    expect(middleSteps).toContain('step2');
    expect(middleSteps).toContain('step3');
  });

  it('should throw error for circular dependencies', () => {
    const steps: Step[] = [
      { id: 'step1', title: 'Step 1', dependsOn: ['step2'] },
      { id: 'step2', title: 'Step 2', dependsOn: ['step1'] },
    ];

    expect(() => topoSort(steps)).toThrow('Circular dependency detected');
  });

  it('should throw error for missing dependency', () => {
    const steps: Step[] = [
      { id: 'step1', title: 'Step 1', dependsOn: ['missing'] },
    ];

    expect(() => topoSort(steps)).toThrow('Step not found: missing');
  });
});
