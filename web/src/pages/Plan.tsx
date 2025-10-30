import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { StepCard } from '../components/StepCard';
import { GeneratedPlan, ProjectContext, Step } from '../types';
import { apiClient } from '../api/client';
import { usePlanStore } from '../store/planStore';

interface PlanLocationState {
  plan: GeneratedPlan;
  context: ProjectContext;
}

export function Plan() {
  const location = useLocation();
  const navigate = useNavigate();
  const { reset } = usePlanStore();
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');

  const { plan, context } = (location.state as PlanLocationState) || {};

  const saveProjectMutation = useMutation({
    mutationFn: (data: { title: string; context: ProjectContext; plan: GeneratedPlan }) =>
      apiClient.createProject(data),
    onSuccess: (project) => {
      alert(`Project "${project.title}" saved successfully!`);
      setShowSaveForm(false);
      setProjectTitle('');
    },
    onError: (error) => {
      alert(`Failed to save project: ${error.message}`);
    },
  });

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectTitle.trim() || !plan || !context) return;
    
    saveProjectMutation.mutate({
      title: projectTitle.trim(),
      context,
      plan,
    });
  };

  const handleStartOver = () => {
    reset();
    navigate('/');
  };

  if (!plan || !context) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">No Plan Found</h1>
          <p className="text-gray-600 mb-6">Please start by generating a plan.</p>
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
          >
            Start Over
          </button>
        </div>
      </div>
    );
  }

  // Create a map of steps for dependency lookup
  const stepMap = new Map(plan.steps.map((step: any) => [step.id, step]));

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Your Project Plan
              </h1>
              <p className="text-lg text-gray-600">
                {context.category === 'paint' && 'Paint Room Project'}
                {context.category === 'laminate' && 'Laminate Flooring Project'}
                {context.category === 'bathroom' && 'Bathroom Mini Renovation'}
                {context.area_m2 && ` • ${context.area_m2}m²`}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowSaveForm(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
              >
                Save Project
              </button>
              <button
                onClick={handleStartOver}
                className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
              >
                Start Over
              </button>
            </div>
          </div>

          {/* Project Summary */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Project Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">{plan.steps.length}</div>
                <div className="text-sm text-gray-600">Total Steps</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">
                  {plan.totals.durationH.toFixed(1)}h
                </div>
                <div className="text-sm text-gray-600">Estimated Duration</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600">
                  ${plan.totals.cost.toFixed(2)}
                </div>
                <div className="text-sm text-gray-600">Estimated Cost</div>
              </div>
            </div>
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold text-gray-900">Project Steps</h2>
        {plan.steps.map((step: any, index: number) => {
          const dependencies = step.dependsOn
            .map((depId: any) => stepMap.get(depId))
            .filter(Boolean) as Step[];

            return (
              <StepCard
                key={step.id}
                step={step}
                stepNumber={index + 1}
                dependencies={dependencies}
              />
            );
          })}
        </div>
      </div>

      {/* Save Project Modal */}
      {showSaveForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Save Project
            </h3>
            <form onSubmit={handleSaveProject}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Title
                </label>
                <input
                  type="text"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter project title"
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saveProjectMutation.isPending}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {saveProjectMutation.isPending ? 'Saving...' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSaveForm(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
