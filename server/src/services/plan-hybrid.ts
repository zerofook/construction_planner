import { extractContext } from "./extract";
import { generatePlan } from "./generator";
import { planWithRag } from "./llm-rag-planner";
import { retrieveRelevant } from "../rag/retrieve";
import { ProjectContext } from "../../../shared/types";
import { Plan } from "../../../shared/plan-schema";

/**
 * Build a universal skeleton plan from context (fallback when no template matches)
 */
function buildUniversalSkeletonPlan(ctx: ProjectContext): any {
  const steps: any[] = [];
  
  if (ctx.category === 'paint') {
    steps.push(
      { id: 'prep', title: 'Surface preparation', dependsOn: [], rationale: 'Prepare surfaces for painting', confidence: 0.5, origin: 'llm_add' },
      { id: 'prime', title: 'Apply primer', dependsOn: ['prep'], rationale: 'Prime surfaces as needed', confidence: 0.5, origin: 'llm_add' },
      { id: 'paint', title: 'Apply paint', dependsOn: ['prime'], rationale: 'Apply paint coats', confidence: 0.5, origin: 'llm_add' },
    );
  } else if (ctx.category === 'laminate') {
    steps.push(
      { id: 'prep', title: 'Prepare subfloor', dependsOn: [], rationale: 'Ensure subfloor is flat and clean', confidence: 0.5, origin: 'llm_add' },
      { id: 'underlay', title: 'Install underlayment', dependsOn: ['prep'], rationale: 'Install underlayment layer', confidence: 0.5, origin: 'llm_add' },
      { id: 'install', title: 'Install laminate', dependsOn: ['underlay'], rationale: 'Install laminate planks', confidence: 0.5, origin: 'llm_add' },
    );
  } else if (ctx.category === 'bathroom') {
    steps.push(
      { id: 'prep', title: 'Preparation', dependsOn: [], rationale: 'Prepare bathroom for renovation', confidence: 0.5, origin: 'llm_add' },
      { id: 'waterproof', title: 'Waterproofing', dependsOn: ['prep'], rationale: 'Apply waterproofing membrane', confidence: 0.5, origin: 'llm_add' },
      { id: 'tile', title: 'Install tiles', dependsOn: ['waterproof'], rationale: 'Install tiles', confidence: 0.5, origin: 'llm_add' },
    );
  } else {
    steps.push(
      { id: 'step1', title: 'Initial step', dependsOn: [], rationale: 'Start project', confidence: 0.4, origin: 'llm_add' },
    );
  }

  return { steps, notes: [] };
}

/**
 * Convert GeneratedPlan steps to Plan schema format
 */
function convertStepsToPlanSchema(steps: any[]): any[] {
  return steps.map((s: any) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    dependsOn: s.dependsOn || [],
    skillLevel: s.skillLevel,
    mode: s.mode,
    materials: s.materials,
    tools: s.tools,
    estimates: s.estimates,
    checks: s.checks,
    rationale: s.rationale || s.description || s.title,
    risks: s.risks || [],
    confidence: s.confidence || 0.7,
    origin: 'template' as const,
    citations: s.citations || [],
  }));
}

/**
 * Hybrid planning: use templates when match found, enrich with RAG
 */
export async function planFromDescriptionHybrid(rawDesc: string) {
  console.log("\n--- HYBRID PLANNING START ---");
  console.log(`Description: "${rawDesc}"`);
  
  const ctx = await extractContext(rawDesc);
  
  // Try to get baseline from templates (existing flow)
  let baseline: any;
  let baselineChoice: any = null;
  
  console.log("\n--- TEMPLATE MATCHING ---");
  console.log(`Context: category=${ctx.category}, interior=${ctx.interior}, substrate=${ctx.substrate}`);
  
  try {
    const plan = await generatePlan(ctx);
    baseline = {
      steps: convertStepsToPlanSchema(plan.steps),
      notes: [],
    };
    baselineChoice = { matched: true, templateId: 'matched' };
    console.log(`✓ Template matched! Baseline has ${baseline.steps.length} steps`);
  } catch (error: any) {
    // No template match, use skeleton
    console.log(`✗ No template match: ${error?.message || 'unknown error'}`);
    baseline = buildUniversalSkeletonPlan(ctx);
    baselineChoice = { matched: false, reason: 'no_template_match' };
    console.log(`✓ Using skeleton plan with ${baseline.steps.length} steps`);
  }

  // RAG query: prioritize raw description and specific params, only add category if relevant
  const qParts = [
    // Include raw description first (most important)
    rawDesc,
    // Add drywall/framing keywords if detected
    ...(ctx.params?.drywall || ctx.params?.framing ? ["drywall", "framing", "partition", "wall"] : []),
    // Only add category if it's relevant (not generic categories for specialized tasks)
    ...(ctx.category !== "general" && !(ctx.params?.drywall || ctx.params?.framing) ? [ctx.category] : []),
    // Add substrate/room_type if present
    ctx.params?.substrate,
    ctx.params?.room_type,
    // Only add interior/exterior if explicitly set (not undefined)
    ...(ctx.interior === true ? ["interior"] : ctx.interior === false ? ["exterior"] : []),
  ]
    .filter(Boolean)
    .join(" ");
  
  console.log("\n--- RAG RETRIEVAL ---");
  console.log(`Query: "${qParts}"`);
  
  const notes = await retrieveRelevant(qParts, 8);
  
  console.log(`✓ Retrieved ${notes.length} relevant notes`);
  if (notes.length > 0) {
    notes.forEach((n, i) => {
      console.log(`  ${i + 1}. [${n.id}] ${n.title} (score: ${(n as any).score?.toFixed(3) || 'N/A'})`);
    });
  }

  // RAG-aware plan (enriches template or replaces if skeleton)
  console.log("\n--- LLM PLAN GENERATION ---");
  console.log(`Baseline steps: ${baseline.steps.length}`);
  console.log(`KB notes provided: ${notes.length}`);
  
  const plan = await planWithRag(
    ctx,
    baseline,
    notes.map((n) => ({ id: n.id, title: n.title, text: n.text }))
  );
  
  console.log(`✓ Generated plan with ${plan.steps.length} steps`);

  // Calculate totals for compatibility
  const totals = {
    durationH: 0,
    cost: 0,
  };
  for (const step of plan.steps) {
    if (step.estimates?.durationH && typeof step.estimates.durationH === 'number') {
      totals.durationH += step.estimates.durationH;
    }
    if (step.estimates?.cost && typeof step.estimates.cost === 'number') {
      totals.cost += step.estimates.cost;
    }
  }

  // Convert to compatible format (include totals)
  const compatiblePlan = {
    ...plan,
    totals,
  };

  console.log("\n--- HYBRID PLANNING COMPLETE ---");
  console.log(`Final plan: ${plan.steps.length} steps, ${totals.durationH}h total, $${totals.cost} total`);
  console.log(`Steps with citations: ${plan.steps.filter(s => s.citations && s.citations.length > 0).length}`);
  console.log("==============================\n");

  return {
    context: ctx,
    baselineChoice,
    plan: compatiblePlan,
    notesUsed: notes.map((n) => ({ id: n.id, title: n.title })),
  };
}

