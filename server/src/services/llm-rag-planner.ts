import OpenAI from "openai";
import { PlanZ } from "../../../shared/plan-schema";

const LOCAL_BASE = (process.env.OLLAMA_BASE || "http://localhost:11434") + "/v1";

function localClient() {
  return new OpenAI({ apiKey: "ollama", baseURL: LOCAL_BASE });
}

function cloudClient() {
  if (!process.env.OPENAI_API_KEY) return null;
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const SYSTEM_PLANNER = `You are a residential construction planner. 

IMPORTANT:
1. Use ONLY the provided CONTEXT NOTES for material specifics, tolerances, and acceptance criteria
2. If a detail is not covered in CONTEXT NOTES, state "Not covered by context" in rationale
3. Output ONLY valid JSON - no other text
4. Provide citations (id + title) for steps that rely on notes
5. Do not invent measurements or details not in notes
6. Every step MUST have: id, title, dependsOn, rationale (min 5 chars), confidence (0-1), origin, citations (array), risks (array)`;

export async function planWithRag(
  ctx: any,
  baseline: any,
  notes: Array<{ id: string; title: string; text: string }>
) {
  console.log(`  Calling LLM planner with:`);
  console.log(`    - Context category: ${ctx.category}`);
  console.log(`    - Baseline steps: ${baseline.steps?.length || 0}`);
  console.log(`    - KB notes: ${notes.length}`);
  
  const contextBlock = notes.map((n, i) => `${i + 1}) [${n.id}] ${n.title}\n${n.text}`).join("\n\n");

  // Simplify prompt for smaller models - provide concrete example
  const baselineSteps = baseline.steps || [];
  const exampleStep = baselineSteps[0] || {
    id: "step-1",
    title: "Prepare workspace",
    dependsOn: [],
    rationale: "Clear area and gather materials",
    confidence: 0.7,
    origin: "template",
    citations: [],
    risks: []
  };

  // Use simpler, more direct prompt with concrete example for smaller models
  const examplePlan = {
    steps: [
      {
        id: "step-1",
        title: "Prepare workspace",
        dependsOn: [],
        rationale: "Clear area and gather required materials",
        confidence: 0.7,
        origin: "llm_add",
        citations: [],
        risks: []
      },
      {
        id: "step-2",
        title: "Install components",
        dependsOn: ["step-1"],
        rationale: "Build and install main components",
        confidence: 0.7,
        origin: "llm_add",
        citations: [],
        risks: []
      }
    ],
    notes: []
  };

  // Build task description based on context
  let taskDescription = `PROJECT: ${ctx.category || 'construction'} project`;
  if (ctx.params?.drywall || ctx.params?.framing) {
    taskDescription += ` - Building drywall/framing partition wall`;
  }
  if (ctx.area_m2) {
    taskDescription += ` (${ctx.area_m2} m²)`;
  }
  if (ctx.interior !== false) {
    taskDescription += ' - interior';
  }

  const messages = [
    { role: "system" as const, content: "You are a construction planner. Return JSON with steps array matching the example format." },
    {
      role: "user" as const,
      content: `${taskDescription}

${contextBlock ? `REFERENCE NOTES:\n${contextBlock}\n` : ''}

BASELINE STEPS TO IMPROVE:
${JSON.stringify(baselineSteps, null, 2)}

EXAMPLE OUTPUT FORMAT:
${JSON.stringify(examplePlan, null, 2)}

TASK: Create detailed construction steps${ctx.params?.drywall || ctx.params?.framing ? ' for building a drywall partition wall (framing, drywall installation, taping, finishing)' : ''}. 

Return JSON following the example format. Each step must have: id, title, dependsOn, rationale (min 5 chars explaining the step), confidence (0-1), origin (MUST be one of: "template", "llm_add", or "llm_adjust"), citations (array of objects: [{"id": "string", "title": "string"}]), risks (array).

IMPORTANT: The "origin" field MUST be one of these three values only: "template", "llm_add", or "llm_adjust". Do NOT use KB note IDs or any other values for origin.

If using details from REFERENCE NOTES, add citations like: [{"id": "note-id-path", "title": "Note Title"}].`,
    },
  ];
  
  console.log(`  Request message length: ${messages[1].content.length} chars`);
  console.log(`  Context notes block length: ${contextBlock.length} chars`);

  const client = localClient();
  let content = "{}";
  let parsed: any = null;
  
  const model = process.env['LOCAL_MODEL'] || "gemma3:4b-instruct";
  console.log(`  Using model: ${model} (local)`);

  try {
    console.log(`  Sending request to LLM...`);
    // Try without forced JSON mode first - sometimes helps with smaller models
    // If that fails, we can try with json_object
    let useJsonMode = true;
    
    const res = await client.chat.completions.create({
      model: process.env['LOCAL_MODEL'] || "gemma3:4b-instruct",
      messages: useJsonMode ? messages : [
        ...messages,
        { role: "user" as const, content: "IMPORTANT: Return ONLY valid JSON, no other text. Start with {" }
      ],
      ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
      temperature: 0.2,
      max_tokens: 2000, // Increase max tokens to ensure room for full response
    });

    console.log(`  Raw API response keys: ${Object.keys(res).join(', ')}`);
    console.log(`  Choices length: ${res.choices?.length || 0}`);
    
    if (!res.choices || res.choices.length === 0) {
      console.error(`  ✗ API response has no choices!`);
      console.error(`  Full response:`, JSON.stringify(res, null, 2));
      throw new Error("LLM returned response with no choices");
    }
    
    const choice = res.choices[0];
    console.log(`  Finish reason: ${choice?.finish_reason || 'unknown'}`);
    console.log(`  Usage:`, res.usage ? JSON.stringify(res.usage) : 'unknown');
    
    content = choice?.message?.content ?? "{}";
    console.log(`  ✓ LLM responded (${content.length} chars)`);
    console.log(`  Raw response preview: ${content.substring(0, 300)}${content.length > 300 ? '...' : ''}`);
    
    // Check if response is empty or invalid
    if (!content || content.trim() === "{}" || content.trim().length < 10) {
      console.error(`  ✗ LLM returned empty or invalid response: "${content}"`);
      console.error(`  Finish reason: ${choice?.finish_reason}`);
      console.error(`  Full response object:`, JSON.stringify(res, null, 2));
      throw new Error("LLM returned empty plan");
    }
    
    let parsedJson: any;
    try {
      parsedJson = JSON.parse(content);
    } catch (parseError: any) {
      console.error(`  ✗ Failed to parse LLM response as JSON: ${parseError?.message}`);
      console.error(`  Full response: ${content}`);
      throw new Error("LLM returned invalid JSON");
    }
    
    // Check if parsed JSON is empty or missing required fields
    if (!parsedJson || !parsedJson.steps || !Array.isArray(parsedJson.steps) || parsedJson.steps.length === 0) {
      console.error(`  ✗ LLM returned plan without steps: ${JSON.stringify(parsedJson)}`);
      throw new Error("LLM returned plan without steps");
    }
    
    // Fix citation format: convert strings to objects
    // Fix origin enum: normalize to valid values
    if (parsedJson.steps && Array.isArray(parsedJson.steps)) {
      for (const step of parsedJson.steps) {
        // Fix citations
        if (step.citations && Array.isArray(step.citations)) {
          step.citations = step.citations.map((cit: any) => {
            if (typeof cit === 'string') {
              // If citation is a string, try to find matching note
              const matchingNote = notes.find(n => n.id.includes(cit) || n.title.includes(cit));
              return { id: matchingNote?.id || cit, title: matchingNote?.title || cit };
            }
            return cit;
          });
        }
        
        // Fix origin enum - must be one of: 'template', 'llm_add', 'llm_adjust'
        if (step.origin) {
          const validOrigins = ['template', 'llm_add', 'llm_adjust'];
          if (!validOrigins.includes(step.origin)) {
            // If origin is invalid (like a KB note ID), default to 'llm_add'
            console.log(`  ⚠️ Fixing invalid origin "${step.origin}" to "llm_add" for step ${step.id}`);
            step.origin = 'llm_add';
          }
        } else {
          // If origin is missing, default to 'llm_add'
          step.origin = 'llm_add';
        }
      }
    }
    
    parsed = PlanZ.safeParse(parsedJson);
    
    if (parsed.success) {
      console.log(`  ✓ Plan validation passed`);
    } else {
      console.log(`  ✗ Plan validation failed: ${parsed.error.issues.length} errors`);
      parsed.error.issues.forEach((issue, i) => {
        console.log(`    ${i + 1}. ${issue.path.join('.')}: ${issue.message}`);
      });
    }
  } catch (error: any) {
    console.error(`  ✗ Local LLM planning failed: ${error?.message || error}`);
    parsed = { success: false, error: { issues: [] } };
  }

  if (!parsed.success) {
    // one-shot local repair - if we got empty response, use simpler prompt
    console.log(`  Attempting to repair schema errors...`);
    
    let repairMessages;
    if (content === "{}" || content.trim().length < 10) {
      // Empty response - try much simpler prompt with concrete example
      console.log(`  Empty response detected - using simplified repair prompt...`);
      repairMessages = [
        { role: "system" as const, content: "You are a construction planner. Return JSON with steps array." },
        {
          role: "user" as const,
          content: `PROJECT: ${ctx.category} project

BASELINE STEPS:
${JSON.stringify(baselineSteps, null, 2)}

EXAMPLE OUTPUT:
${JSON.stringify({
  steps: [
    {
      id: "step-1",
      title: "Prepare area",
      dependsOn: [],
      rationale: "Clear workspace and gather materials",
      confidence: 0.7,
      origin: "llm_add",
      citations: [],
      risks: []
    },
    {
      id: "step-2",
      title: "Install framing",
      dependsOn: ["step-1"],
      rationale: "Build structure for wall",
      confidence: 0.7,
      origin: "llm_add",
      citations: [],
      risks: []
    }
  ],
  notes: []
}, null, 2)}

Return JSON matching the example format.`
        }
      ];
    } else {
      // Non-empty but invalid - try to fix schema errors
      repairMessages = [
        ...messages,
        { role: "assistant" as const, content },
        {
          role: "user" as const,
          content: `Fix to match schema errors: ${JSON.stringify(parsed.error?.issues || [])}. Return JSON only.`,
        },
      ];
    }
    
    try {
      const repair = await client.chat.completions.create({
        model: process.env['LOCAL_MODEL'] || "gemma3:4b-instruct",
        messages: repairMessages,
        response_format: { type: "json_object" },
        temperature: 0.2,
        max_tokens: 2000,
      });
      content = repair.choices[0]?.message?.content ?? "{}";
      
      if (content && content !== "{}" && content.trim().length > 10) {
        let parsedJson: any;
        try {
          parsedJson = JSON.parse(content);
        } catch (e) {
          console.log(`  ✗ Repair returned invalid JSON`);
          parsedJson = null;
        }
        
        if (parsedJson) {
          // Fix citation format: convert strings to objects
          // Fix origin enum: normalize to valid values
          if (parsedJson.steps && Array.isArray(parsedJson.steps)) {
            for (const step of parsedJson.steps) {
              // Fix citations
              if (step.citations && Array.isArray(step.citations)) {
                step.citations = step.citations.map((cit: any) => {
                  if (typeof cit === 'string') {
                    // If citation is a string, try to find matching note
                    const matchingNote = notes.find(n => n.id.includes(cit) || n.title.includes(cit));
                    return { id: matchingNote?.id || cit, title: matchingNote?.title || cit };
                  }
                  return cit;
                });
              }
              
              // Fix origin enum - must be one of: 'template', 'llm_add', 'llm_adjust'
              if (step.origin) {
                const validOrigins = ['template', 'llm_add', 'llm_adjust'];
                if (!validOrigins.includes(step.origin)) {
                  // If origin is invalid (like a KB note ID), default to 'llm_add'
                  console.log(`  ⚠️ Fixing invalid origin "${step.origin}" to "llm_add" for step ${step.id}`);
                  step.origin = 'llm_add';
                }
              } else {
                // If origin is missing, default to 'llm_add'
                step.origin = 'llm_add';
              }
            }
          }
          
          parsed = PlanZ.safeParse(parsedJson);
          
          if (parsed.success) {
            console.log(`  ✓ Repair successful - got ${parsed.data.steps.length} steps`);
          } else {
            console.log(`  ✗ Repair failed: still has ${parsed.error.issues.length} errors`);
            parsed.error.issues.forEach((issue, i) => {
              console.log(`    ${i + 1}. ${issue.path.join('.')}: ${issue.message}`);
            });
          }
        }
      } else {
        console.log(`  ✗ Repair returned empty response again`);
      }
    } catch (repairError: any) {
      console.error(`  ✗ Repair attempt failed: ${repairError?.message || repairError}`);
    }
  }

  // Optional cloud fallback if still invalid or confidences low
  const avgConf = (p: any) =>
    (p.steps || []).reduce((a: number, s: any) => a + (s.confidence ?? 0), 0) / Math.max(1, (p.steps || []).length);

  if (!parsed.success || (parsed.success && avgConf(parsed.data) < (Number(process.env['PLAN_CONF_MIN']) || 0.55))) {
    const confidenceThreshold = Number(process.env['PLAN_CONF_MIN']) || 0.55;
    const avgConfidence = parsed.success ? avgConf(parsed.data) : 0;
    
    if (!parsed.success) {
      console.log(`  Plan invalid, trying cloud fallback...`);
    } else {
      console.log(`  Average confidence ${avgConfidence.toFixed(2)} < ${confidenceThreshold}, trying cloud fallback...`);
    }
    
    const cloud = cloudClient();
    if (cloud) {
      try {
        console.log(`  Using cloud model: ${process.env['CLOUD_MODEL'] || "gpt-4o-mini"}`);
        const cres = await cloud.chat.completions.create({
          model: process.env['CLOUD_MODEL'] || "gpt-4o-mini",
          messages,
          response_format: { type: "json_object" },
          temperature: 0.2,
        });
        const c = JSON.parse(cres.choices[0]?.message?.content || "{}");
        const cloudPlan = PlanZ.parse(c);
        console.log(`  ✓ Cloud fallback successful: ${cloudPlan.steps.length} steps`);
        return cloudPlan;
      } catch (cloudError: any) {
        console.error(`  ✗ Cloud fallback failed: ${cloudError?.message || cloudError}`);
      }
    } else {
      console.log(`  ✗ No cloud API key configured, skipping fallback`);
    }
  }

  if (parsed.success) {
    const stepsWithCitations = parsed.data.steps.filter((s: any) => s.citations && s.citations.length > 0).length;
    console.log(`  ✓ Final plan: ${parsed.data.steps.length} steps, ${stepsWithCitations} with citations`);
    return parsed.data;
  }

  // Last resort: return baseline with minimal structure
  console.log(`  ⚠️ Using baseline plan as fallback (LLM planning failed)`);
  try {
    // Ensure baseline has required PlanZ schema fields
    const minimalPlan = {
      steps: Array.isArray(baseline.steps)
        ? baseline.steps.map((s: any, i: number) => ({
            id: s.id || `step-${i}`,
            title: s.title || `Step ${i + 1}`,
            dependsOn: s.dependsOn || [],
            rationale: s.rationale || s.description || s.title || "Generated from baseline",
            confidence: s.confidence || 0.5,
            origin: s.origin || "llm_add",
            risks: s.risks || [],
            citations: s.citations || [],
            // Include optional fields if present
            ...(s.description && { description: s.description }),
            ...(s.skillLevel && { skillLevel: s.skillLevel }),
            ...(s.mode && { mode: s.mode }),
            ...(s.materials && { materials: s.materials }),
            ...(s.tools && { tools: s.tools }),
            ...(s.estimates && { estimates: s.estimates }),
            ...(s.checks && { checks: s.checks }),
          }))
        : [],
      notes: baseline.notes || [],
    };
    return PlanZ.parse(minimalPlan);
  } catch (fallbackError: any) {
    console.error(`  ✗ Even baseline fallback failed: ${fallbackError?.message}`);
    // Absolute last resort: create a single minimal step
    const emergencyPlan = {
      steps: [
        {
          id: "step-1",
          title: "Project setup",
          dependsOn: [],
          rationale: "Starting project from baseline",
          confidence: 0.3,
          origin: "llm_add" as const,
          risks: [],
          citations: [],
        },
      ],
      notes: [],
    };
    return PlanZ.parse(emergencyPlan);
  }
}

