import { useState, useEffect } from 'react';
import { z } from 'zod';
import { ProjectContext, Category } from '../types';

const contextSchema = z.object({
  category: z.enum(['paint', 'laminate', 'bathroom']),
  area_m2: z.number().min(0.1).optional(),
  interior: z.boolean().optional(),
  substrate: z.string().optional(),
  ceiling: z.boolean().optional(),
  has_old_paint: z.boolean().optional(),
});

interface ContextFormProps {
  onSubmit: (context: ProjectContext) => void;
  loading?: boolean;
  prefillContext?: Partial<ProjectContext>;
}

export function ContextForm({ onSubmit, loading = false, prefillContext }: ContextFormProps) {
  const [formData, setFormData] = useState<Partial<ProjectContext>>({
    category: prefillContext?.category || 'paint',
    interior: prefillContext?.interior !== undefined ? prefillContext.interior : true,
    area_m2: prefillContext?.area_m2,
    substrate: prefillContext?.substrate,
    ceiling: prefillContext?.ceiling,
    has_old_paint: prefillContext?.has_old_paint,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (prefillContext) {
      setFormData((prev) => ({
        ...prev,
        category: prefillContext.category || prev.category,
        interior: prefillContext.interior !== undefined ? prefillContext.interior : prev.interior,
        area_m2: prefillContext.area_m2 !== undefined ? prefillContext.area_m2 : prev.area_m2,
        substrate: prefillContext.substrate !== undefined ? prefillContext.substrate : prev.substrate,
        ceiling: prefillContext.ceiling !== undefined ? prefillContext.ceiling : prev.ceiling,
        has_old_paint: prefillContext.has_old_paint !== undefined ? prefillContext.has_old_paint : prev.has_old_paint,
      }));
    }
  }, [prefillContext]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const validatedData = contextSchema.parse(formData);
      setErrors({});
      onSubmit(validatedData);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(fieldErrors);
      }
    }
  };

  const handleChange = (field: keyof ProjectContext, value: any) => {
    setFormData((prev: Partial<ProjectContext>) => ({ ...prev, [field]: value }));
    if (errors[field as string]) {
      setErrors((prev: Record<string, string>) => ({ ...prev, [field as string]: '' }));
    }
  };

  const categoryOptions: { value: Category; label: string }[] = [
    { value: 'paint', label: 'Paint Room' },
    { value: 'laminate', label: 'Lay Laminate Flooring' },
    { value: 'bathroom', label: 'Bathroom Mini Renovation' },
  ];

  const substrateOptions = [
    { value: 'plaster', label: 'Plaster' },
    { value: 'gypsum', label: 'Gypsum' },
    { value: 'paint', label: 'Existing Paint' },
    { value: 'wood', label: 'Wood' },
    { value: 'concrete', label: 'Concrete' },
  ];

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Project Type *
        </label>
        <select
          value={formData.category || ''}
          onChange={(e) => handleChange('category', e.target.value as Category)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {categoryOptions.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Area (m²)
        </label>
        <input
          type="number"
          step="0.1"
          min="0.1"
          value={formData.area_m2 || ''}
          onChange={(e) => handleChange('area_m2', e.target.value ? parseFloat(e.target.value) : undefined)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter area in square meters"
        />
        {errors.area_m2 && <p className="text-red-500 text-sm mt-1">{errors.area_m2}</p>}
      </div>

      <div>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={formData.interior || false}
            onChange={(e) => handleChange('interior', e.target.checked)}
            className="mr-2"
          />
          <span className="text-sm font-medium text-gray-700">Interior project</span>
        </label>
      </div>

      {formData.category === 'paint' && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Substrate
            </label>
            <select
              value={formData.substrate || ''}
              onChange={(e) => handleChange('substrate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select substrate</option>
              {substrateOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.ceiling || false}
                onChange={(e) => handleChange('ceiling', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Include ceiling</span>
            </label>
          </div>

          <div>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.has_old_paint || false}
                onChange={(e) => handleChange('has_old_paint', e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm font-medium text-gray-700">Has old paint to remove</span>
            </label>
          </div>
        </>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Generating Plan...' : 'Generate Plan'}
      </button>
    </form>
  );
}
