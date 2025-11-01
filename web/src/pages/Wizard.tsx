import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ContextForm } from '../components/ContextForm';
import { ProjectContext, GeneratedPlan } from '../types';
import { apiClient } from '../api/client';

export function Wizard() {
  const navigate = useNavigate();
  const [context, setContext] = useState<ProjectContext | null>(null);
  const [description, setDescription] = useState('');
  const [pendingPlan, setPendingPlan] = useState<any>(null);
  const [extractedCtx, setExtractedCtx] = useState<any>(null);
  const [baselineChoice, setBaselineChoice] = useState<any>(null);
  const [prefillNotice, setPrefillNotice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const { data: plan, isLoading, error: queryError } = useQuery({
    queryKey: ['generate-plan', context],
    queryFn: () => apiClient.generatePlan(context!),
    enabled: !!context,
  });

  const handleContextSubmit = async (newContext: ProjectContext) => {
    // If we have a pending plan from free-form, navigate to it
    if (pendingPlan) {
      navigate('/plan', { 
        state: { 
          plan: pendingPlan, 
          context: extractedCtx || newContext, 
          baselineChoice,
          notesUsed: pendingPlan.notesUsed 
        } 
      });
      return;
    }

    // Otherwise, use the standard flow
    setContext(newContext);
  };

  const handleDescriptionSubmit = async (e: React.FormEvent | React.KeyboardEvent) => {
    if (e && 'preventDefault' in e) {
      e.preventDefault();
    }
    
    if (pendingPlan) {
      navigate('/plan', { 
        state: { 
          plan: pendingPlan, 
          context: extractedCtx, 
          baselineChoice,
          notesUsed: pendingPlan.notesUsed 
        } 
      });
      return;
    }

    if (description.trim().length >= 8) {
      setLoading(true);
      setError(null);
      
      try {
        const res = await apiClient.generatePlanFromDescription(description);
        
        // Prefill visible fields from returned context
        const ctx = res.context;
        setExtractedCtx(ctx);
        setBaselineChoice(res.baselineChoice);
        setPendingPlan({ ...res.plan, notesUsed: res.notesUsed });
        setPrefillNotice(true);
      } catch (err: any) {
        setError(err);
      } finally {
        setLoading(false);
      }
      return;
    }
  };

  const handlePlanGenerated = (plan: GeneratedPlan) => {
    navigate('/plan', { state: { plan, context } });
  };

  // If we have a plan from standard query, navigate to it
  if (plan && context && !pendingPlan) {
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
          
          {(error || queryError) && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-800">
                Error generating plan: {(error || queryError)?.message}
              </p>
            </div>
          )}

          {prefillNotice && pendingPlan && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-blue-800">
                Plan generated! Fields below have been prefilled from your description. Review and submit to continue.
              </p>
            </div>
          )}

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="font-medium">Describe your project (optional)</div>
                <textarea
                  className="w-full border rounded p-2 h-28 mt-2"
                  placeholder="e.g., Replace laminate in hallway and repaint walls; concrete substrate; ~12 m²."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading || isLoading}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleDescriptionSubmit(e);
                    }
                  }}
                />
                <p className="text-xs text-gray-500 mt-1">
                  If filled, we'll auto-detect details and use RAG to enrich steps with citations.
                </p>
              </label>
              {description.trim().length >= 8 && !pendingPlan && (
                <button
                  type="button"
                  onClick={handleDescriptionSubmit}
                  disabled={loading || isLoading}
                  className="mt-2 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Generating Plan...' : 'Generate Plan from Description'}
                </button>
              )}
            </div>

            <ContextForm 
              onSubmit={handleContextSubmit}
              loading={isLoading || loading}
              prefillContext={extractedCtx}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
