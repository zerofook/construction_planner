import { Step } from '../types';
import { usePlanStore } from '../store/planStore';

interface StepCardProps {
  step: Step;
  stepNumber: number;
  dependencies: Step[];
}

export function StepCard({ step, stepNumber, dependencies }: StepCardProps) {
  const { isStepCompleted, toggleStep } = usePlanStore();
  const isCompleted = isStepCompleted(step.id);

  const getSkillLevelColor = (level?: string) => {
    switch (level) {
      case 'basic': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'expert': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getModeColor = (mode?: string) => {
    switch (mode) {
      case 'DIY': return 'bg-blue-100 text-blue-800';
      case 'PRO': return 'bg-purple-100 text-purple-800';
      case 'EITHER': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 border-l-4 ${
      isCompleted ? 'border-green-500 bg-green-50' : 'border-gray-300'
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium text-gray-500">Step {stepNumber}</span>
            {step.skillLevel && (
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSkillLevelColor(step.skillLevel)}`}>
                {step.skillLevel}
              </span>
            )}
            {step.mode && (
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getModeColor(step.mode)}`}>
                {step.mode}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{step.title}</h3>
          {step.description && (
            <p className="text-gray-600 mb-4">{step.description}</p>
          )}
        </div>
        <button
          onClick={() => toggleStep(step.id)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            isCompleted
              ? 'bg-green-100 text-green-800 hover:bg-green-200'
              : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
          }`}
        >
          {isCompleted ? '✓ Completed' : 'Mark Done'}
        </button>
      </div>

      {dependencies.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Dependencies:</h4>
          <div className="flex flex-wrap gap-2">
            {dependencies.map(dep => (
              <span
                key={dep.id}
                className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
              >
                {dep.title}
              </span>
            ))}
          </div>
        </div>
      )}

      {step.materials && step.materials.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Materials:</h4>
          <ul className="space-y-1">
            {step.materials.map((material: any, index: number) => (
              <li key={index} className="text-sm text-gray-600">
                • {material.name}
                {material.qty && material.unit && (
                  <span className="font-medium"> ({material.qty} {material.unit})</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {step.tools && step.tools.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Tools:</h4>
          <ul className="space-y-1">
            {step.tools.map((tool: any, index: number) => (
              <li key={index} className="text-sm text-gray-600">
                • {tool.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {step.estimates && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          {step.estimates.durationH && (
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-sm font-medium text-gray-700">Duration</div>
              <div className="text-lg font-semibold text-gray-900">
                {typeof step.estimates.durationH === 'number' 
                  ? `${step.estimates.durationH.toFixed(1)}h`
                  : step.estimates.durationH
                }
              </div>
            </div>
          )}
          {step.estimates.cost && (
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-sm font-medium text-gray-700">Cost</div>
              <div className="text-lg font-semibold text-gray-900">
                ${typeof step.estimates.cost === 'number' 
                  ? step.estimates.cost.toFixed(2)
                  : step.estimates.cost
                }
              </div>
            </div>
          )}
        </div>
      )}

      {step.checks && step.checks.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Checklist:</h4>
          <ul className="space-y-1">
            {step.checks.map((check: any, index: number) => (
              <li key={index} className="text-sm text-gray-600">
                ☐ {check}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
