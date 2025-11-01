import OpenAI from "openai";
import { ProjectContext, Category } from "../../../shared/types";
import { z } from "zod";

const LOCAL_BASE = (process.env['OLLAMA_BASE'] || "http://localhost:11434") + "/v1";

function localClient() {
  return new OpenAI({ apiKey: "ollama", baseURL: LOCAL_BASE });
}

function cloudClient() {
  if (!process.env['OPENAI_API_KEY']) return null;
  return new OpenAI({ apiKey: process.env['OPENAI_API_KEY'] });
}

const ExtractSchema = z.object({
  category: z.enum(['paint', 'laminate', 'bathroom']).or(z.literal('general')),
  area_m2: z.number().optional(),
  interior: z.boolean().optional(),
  substrate: z.string().optional(),
  ceiling: z.boolean().optional(),
  has_old_paint: z.boolean().optional(),
  room_type: z.string().optional(),
  params: z.record(z.any()).optional(),
});

/**
 * Keyword-based category detection (fallback)
 */
function detectCategoryFromKeywords(text: string): Category {
  const lower = text.toLowerCase();
  
  // Drywall/framing keywords (new category or general)
  if (lower.match(/\b(drywall|dry wall|framing|frame|partition|partition wall|stud|studs|gypsum board|sheetrock)\b/)) {
    // Drywall is close to paint category but distinct - classify as paint for now
    // but we could add a "framing" category later
    return 'paint';
  }
  
  // Bathroom keywords
  if (lower.match(/\b(bathroom|bath|shower|toilet|tile|tiles|tiling|grout|waterproof|bathroom renovation)\b/)) {
    return 'bathroom';
  }
  
  // Laminate keywords
  if (lower.match(/\b(laminate|laminate flooring|flooring|floor|underlay|underlayment|expansion gap|acclimation)\b/) &&
      !lower.includes('tile') && !lower.includes('bathroom')) {
    return 'laminate';
  }
  
  // Paint keywords
  if (lower.match(/\b(paint|painting|primer|primer|coat|coats|brush|roller|wall|walls|ceiling|paint room)\b/) &&
      !lower.includes('bathroom') && !lower.includes('tile') && !lower.includes('drywall') && !lower.includes('dry wall')) {
    return 'paint';
  }
  
  // Default fallback
  return 'paint';
}

export async function extractContext(rawDesc: string): Promise<ProjectContext & { params?: Record<string, any> }> {
  console.log("\n--- CONTEXT EXTRACTION ---");
  console.log(`Input: "${rawDesc}"`);
  
  const systemPrompt = `You are a construction project classifier. Extract project context from free text descriptions.

CATEGORIES:
- "bathroom": Bathroom renovations, tiling bathrooms, installing fixtures, waterproofing, grouting
- "laminate": Installing laminate flooring, floor preparation, underlayment installation
- "paint": Painting walls, ceilings, rooms, applying primer and paint coats (NOT building/installing drywall)
- "general": Only if none of the above clearly apply

Return JSON only matching:
{
  "category": "paint" | "laminate" | "bathroom" | "general",
  "area_m2": number (optional),
  "interior": boolean (optional),
  "substrate": string (optional, e.g., "concrete", "wood", "plaster"),
  "ceiling": boolean (optional),
  "has_old_paint": boolean (optional),
  "room_type": string (optional, e.g., "hallway", "bathroom"),
  "params": object (optional, for any additional extracted parameters like "drywall", "framing", "partition")
}

IMPORTANT: 
- If the description mentions "bathroom", "tile", "tiles", or bathroom-related work, use category "bathroom".
- If it mentions replacing laminate or installing flooring, use "laminate".
- If it mentions painting walls or rooms, use "paint".
- If it mentions "drywall", "dry wall", "framing", "frame", "partition", "stud", "studs", "gypsum board", "sheetrock", "build wall", "split room", use category "general" and add "drywall": true or "framing": true to params.`;

  const userPrompt = `Extract context from: "${rawDesc}"`;

  const messages = [
    { role: "system" as const, content: systemPrompt },
    { role: "user" as const, content: userPrompt },
  ];

  let client = localClient();
  let parsed: any = null;

  try {
    const model = process.env['LOCAL_MODEL'] || "gemma3";
    console.log(`Using LLM model: ${model} (local)`);
    console.log(`API base URL: ${LOCAL_BASE}`);
    console.log(`Request messages:`, JSON.stringify(messages, null, 2));
    
    const res = await client.chat.completions.create({
      model: model,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    console.log(`Raw API response keys: ${Object.keys(res).join(', ')}`);
    console.log(`Choices length: ${res.choices?.length || 0}`);
    
    if (!res.choices || res.choices.length === 0) {
      console.error(`✗ API response has no choices!`);
      console.error(`Full response object:`, JSON.stringify(res, null, 2));
      throw new Error("LLM returned response with no choices");
    }
    
    const choice = res.choices[0];
    console.log(`Choice keys: ${Object.keys(choice || {}).join(', ')}`);
    console.log(`Message keys: ${Object.keys(choice?.message || {}).join(', ')}`);
    console.log(`Finish reason: ${choice?.finish_reason || 'unknown'}`);
    
    const content = choice?.message?.content ?? "{}";
    console.log(`LLM raw response length: ${content.length}`);
    console.log(`LLM raw response: ${content.substring(0, 500)}${content.length > 500 ? '...' : ''}`);
    
    if (!content || content === "{}" || content.trim().length === 0) {
      console.error(`✗ LLM returned completely empty response!`);
      console.error(`Full response object:`, JSON.stringify(res, null, 2));
      console.error(`Finish reason: ${choice?.finish_reason}`);
      throw new Error("LLM returned empty response");
    }
    
    let parsedJson: any;
    try {
      parsedJson = JSON.parse(content);
    } catch (parseError: any) {
      console.error(`✗ Failed to parse LLM response as JSON: ${parseError?.message}`);
      console.error(`Full response: ${content}`);
      throw new Error("LLM returned invalid JSON");
    }
    
    // Check if response is empty or missing required fields
    if (!parsedJson || Object.keys(parsedJson).length === 0 || !parsedJson.category) {
      console.warn(`✗ LLM returned empty or incomplete response: ${JSON.stringify(parsedJson)}`);
      console.log(`Using keyword fallback instead...`);
      throw new Error("LLM returned empty response");
    }
    
    // Transform null to undefined for optional fields (Zod doesn't accept null for optional)
    parsedJson = Object.fromEntries(
      Object.entries(parsedJson).map(([key, value]) => [key, value === null ? undefined : value])
    );
    
    parsed = ExtractSchema.parse(parsedJson);
    console.log(`✓ LLM extracted: ${JSON.stringify(parsed)}`);
    
    // Validate LLM output with keyword detection as sanity check
    const keywordCategory = detectCategoryFromKeywords(rawDesc);
    if (parsed.category !== keywordCategory && parsed.category !== "general") {
      // If LLM disagrees strongly with keywords, log it but trust LLM for now
      // (LLM might understand context better)
      console.log(`Category mismatch: LLM said "${parsed.category}", keywords suggest "${keywordCategory}"`);
      
      // Override only in obvious cases (e.g., bathroom mentioned but LLM says paint)
      const lowerDesc = rawDesc.toLowerCase();
      if ((lowerDesc.includes('bathroom') || lowerDesc.includes('tile')) && parsed.category === 'paint') {
        console.log(`Correcting: bathroom/tile mentioned but got paint, using bathroom`);
        parsed.category = 'bathroom';
      }
    }
  } catch (error: any) {
    console.error(`✗ Local LLM extraction failed: ${error?.message || error}`);
    // Fallback to cloud if local fails
    const cloud = cloudClient();
    if (cloud) {
      try {
        const res = await cloud.chat.completions.create({
          model: process.env['CLOUD_MODEL'] || "gpt-4o-mini",
          messages,
          response_format: { type: "json_object" },
          temperature: 0.2,
        });
        const content = res.choices[0]?.message?.content ?? "{}";
        let parsedJson = JSON.parse(content);
        
        // Transform null to undefined for optional fields
        parsedJson = Object.fromEntries(
          Object.entries(parsedJson).map(([key, value]) => [key, value === null ? undefined : value])
        );
        
        parsed = ExtractSchema.parse(parsedJson);
      } catch (cloudError) {
        console.error("Context extraction failed:", cloudError);
        // Default to general category
        parsed = { category: "general" };
      }
    } else {
      console.error("Context extraction failed:", error);
      // Use keyword-based fallback
      const keywordCategory = detectCategoryFromKeywords(rawDesc);
      console.log(`Using keyword fallback: ${keywordCategory}`);
      parsed = { category: keywordCategory };
    }
  }

  // Map to ProjectContext - if general, use keyword-based detection
  let category: Category;
  if (parsed.category === "general") {
    category = detectCategoryFromKeywords(rawDesc);
    console.log(`Category was "general", using keyword fallback: ${category}`);
  } else {
    category = parsed.category as Category;
  }

  const context: ProjectContext & { params?: Record<string, any> } = {
    category,
    area_m2: parsed.area_m2,
    // Default interior to true for bathroom/laminate if not specified (most construction is interior)
    interior: parsed.interior !== undefined ? parsed.interior : (category === 'bathroom' || category === 'laminate' ? true : undefined),
    substrate: parsed.substrate,
    ceiling: parsed.ceiling,
    has_old_paint: parsed.has_old_paint,
  };

  if (parsed.room_type || parsed.params) {
    context.params = {
      ...parsed.params,
      room_type: parsed.room_type,
    };
  }

  console.log(`✓ Final context: ${JSON.stringify(context, null, 2)}`);
  console.log("--- EXTRACTION COMPLETE ---\n");
  
  return context;
}

