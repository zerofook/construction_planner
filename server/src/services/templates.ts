import { Template } from '../../shared/types';
import { query } from '../db';

const SEED_TEMPLATES: Template[] = [
  {
    id: 'paint-room',
    appliesIf: { 
      category: 'paint', 
      interior: true, 
      substrate: ['plaster', 'gypsum', 'paint'] 
    },
    inputs: ['area_m2', 'ceiling', 'has_old_paint'],
    steps: [
      {
        id: 'masking',
        title: 'Mask & protect',
        dependsOn: [],
        materials: [
          { name: 'Masking tape', qtyExpr: 'area_m2*0.4', unit: 'm' }
        ],
        estimates: { durationH: 'area_m2*0.03', cost: 'area_m2*0.2' }
      },
      {
        id: 'patch',
        title: 'Patch holes',
        dependsOn: ['masking'],
        estimates: { durationH: 'area_m2*0.02', cost: 15 }
      },
      {
        id: 'prime',
        title: 'Prime walls',
        dependsOn: ['patch'],
        materials: [
          { name: 'Primer', qtyExpr: 'area_m2/10', unit: 'L' }
        ],
        estimates: { durationH: 'area_m2*0.04', cost: 'area_m2*0.5' }
      },
      {
        id: 'paint1',
        title: 'Paint coat 1',
        dependsOn: ['prime'],
        materials: [
          { name: 'Paint', qtyExpr: 'area_m2/12', unit: 'L' }
        ],
        estimates: { durationH: 'area_m2*0.05', cost: 'area_m2*1.2' }
      },
      {
        id: 'paint2',
        title: 'Paint coat 2',
        dependsOn: ['paint1'],
        estimates: { durationH: 'area_m2*0.04', cost: 'area_m2*0.9' }
      }
    ]
  },
  {
    id: 'lay-laminate',
    appliesIf: { 
      category: 'laminate', 
      interior: true 
    },
    inputs: ['area_m2'],
    steps: [
      {
        id: 'acclimate',
        title: 'Acclimate boards (48h)',
        dependsOn: [],
        checks: ['Packages stored flat']
      },
      {
        id: 'underlay',
        title: 'Install underlayment',
        dependsOn: ['acclimate'],
        materials: [
          { name: 'Underlay', qtyExpr: 'area_m2*1.05', unit: 'm2' }
        ],
        estimates: { durationH: 'area_m2*0.02', cost: 'area_m2*0.6' }
      },
      {
        id: 'install',
        title: 'Install laminate',
        dependsOn: ['underlay'],
        materials: [
          { name: 'Laminate', qtyExpr: 'area_m2*1.07', unit: 'm2' }
        ],
        estimates: { durationH: 'area_m2*0.06', cost: 'area_m2*1.8' }
      },
      {
        id: 'skirting',
        title: 'Fit skirting/trim',
        dependsOn: ['install'],
        materials: [
          { name: 'Skirting', qtyExpr: 'Math.sqrt(area_m2)*4', unit: 'm' }
        ],
        estimates: { durationH: 'area_m2*0.02', cost: 'area_m2*0.7' }
      }
    ]
  },
  {
    id: 'bathroom-mini',
    appliesIf: { 
      category: 'bathroom', 
      interior: true 
    },
    inputs: ['area_m2'],
    steps: [
      {
        id: 'shutoff',
        title: 'Shut off water & power',
        dependsOn: [],
        mode: 'EITHER',
        skillLevel: 'basic'
      },
      {
        id: 'demo',
        title: 'Selective demolition',
        dependsOn: ['shutoff'],
        mode: 'EITHER',
        estimates: { durationH: 'area_m2*0.06', cost: 'area_m2*1.0' }
      },
      {
        id: 'waterproof',
        title: 'Prep & waterproof',
        dependsOn: ['demo'],
        mode: 'EITHER',
        materials: [
          { name: 'Membrane', qtyExpr: 'area_m2*1.2', unit: 'm2' }
        ],
        estimates: { durationH: 'area_m2*0.05', cost: 'area_m2*2.4' }
      },
      {
        id: 'tile',
        title: 'Tile install',
        dependsOn: ['waterproof'],
        mode: 'EITHER',
        materials: [
          { name: 'Tile', qtyExpr: 'area_m2*1.05', unit: 'm2' }
        ],
        estimates: { durationH: 'area_m2*0.1', cost: 'area_m2*6.0' }
      },
      {
        id: 'grout',
        title: 'Grout & clean',
        dependsOn: ['tile'],
        mode: 'EITHER',
        estimates: { durationH: 'area_m2*0.04', cost: 'area_m2*1.0' }
      }
    ]
  }
];

export async function getTemplates(): Promise<Template[]> {
  const result = await query('SELECT * FROM templates');
  return result.rows.map((row: any) => row.body);
}

export async function seedTemplates(): Promise<void> {
  for (const template of SEED_TEMPLATES) {
    await query(
      'INSERT INTO templates (id, applies_if, body) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
      [template.id, JSON.stringify(template.appliesIf), JSON.stringify(template)]
    );
  }
}
