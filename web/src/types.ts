// Define types locally for web app
export type Category = 'paint' | 'laminate' | 'bathroom';

export type ProjectContext = {
  category: Category;
  area_m2?: number | undefined;
  interior?: boolean | undefined;
  substrate?: string | undefined;
  ceiling?: boolean | undefined;
  has_old_paint?: boolean | undefined;
};

export type Material = { 
  name: string; 
  unit?: string; 
  qty?: number; 
  qtyExpr?: string; 
  sku?: string; 
};

export type Tool = { 
  name: string; 
};

export type Step = {
  id: string;
  title: string;
  description?: string | undefined;
  dependsOn: string[];
  skillLevel?: 'basic' | 'intermediate' | 'expert' | undefined;
  mode?: 'DIY' | 'PRO' | 'EITHER' | undefined;
  materials?: Material[] | undefined;
  tools?: Tool[] | undefined;
  estimates?: { 
    durationH?: number | string | undefined; 
    cost?: number | string | undefined; 
  } | undefined;
  checks?: string[] | undefined;
  metadata?: any;
  areaId?: string | undefined;
};

export type Template = {
  id: string;
  appliesIf: Record<string, any>;
  inputs?: string[];
  steps: Step[];
};

export type GeneratedPlan = { 
  steps: Step[]; 
  totals: { 
    durationH: number; 
    cost: number; 
  }; 
};

export type Project = {
  id: string;
  title: string;
  context: ProjectContext;
  created_at: string;
  steps?: Step[];
};
