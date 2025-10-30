import { create } from 'zustand';

interface PlanStore {
  completedSteps: Set<string>;
  toggleStep: (stepId: string) => void;
  isStepCompleted: (stepId: string) => boolean;
  reset: () => void;
}

export const usePlanStore = create<PlanStore>((set, get) => ({
  completedSteps: new Set(),
  
  toggleStep: (stepId: string) => {
    set((state) => {
      const newCompleted = new Set(state.completedSteps);
      if (newCompleted.has(stepId)) {
        newCompleted.delete(stepId);
      } else {
        newCompleted.add(stepId);
      }
      return { completedSteps: newCompleted };
    });
  },
  
  isStepCompleted: (stepId: string) => {
    return get().completedSteps.has(stepId);
  },
  
  reset: () => {
    set({ completedSteps: new Set() });
  },
}));
