import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ContextForm } from '../components/ContextForm';
import { ProjectContext, GeneratedPlan } from '../types';
import { apiClient } from '../api/client';

export function Wizard() {
  const navigate = useNavigate();
  const [context, setContext] = useState<ProjectContext | null>(null);

  const { data: plan, isLoading, error } = useQuery({
    queryKey: ['generate-plan', context],
    queryFn: () => apiClient.generatePlan(context!),
    enabled: !!context,
  });

  const handleContextSubmit = (newContext: ProjectContext) => {
    setContext(newContext);
  };

  const handlePlanGenerated = (plan: GeneratedPlan) => {
    // Navigate to plan view with the generated plan
    navigate('/plan', { state: { plan, context } });
  };

  // If we have a plan, navigate to it
  if (plan && context) {
    handlePlanGenerated(plan);
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Construction Project Planner
          </h1>
          <p className="text-lg text-gray-600">
            Get a step-by-step plan for your DIY or professional construction project
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            Tell us about your project
          </h2>
          
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-800">
                Error generating plan: {error.message}
              </p>
            </div>
          )}

          <ContextForm 
            onSubmit={handleContextSubmit}
            loading={isLoading}
          />
        </div>
      </div>
    </div>
  );
}
