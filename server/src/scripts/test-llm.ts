import OpenAI from "openai";

const OLLAMA_BASE = process.env['OLLAMA_BASE'] || "http://localhost:11434";
const LOCAL_MODEL = process.env['LOCAL_MODEL'] || "gemma3";
const LOCAL_BASE = `${OLLAMA_BASE}/v1`;

console.log("\n=== LLM DEBUG TEST ===\n");
console.log(`Ollama base URL: ${OLLAMA_BASE}`);
console.log(`Local model: ${LOCAL_MODEL}`);
console.log(`API base URL: ${LOCAL_BASE}\n`);

const client = new OpenAI({ apiKey: "ollama", baseURL: LOCAL_BASE });

async function testLLM() {
  try {
    console.log("1. Testing simple chat completion...");
    const response = await client.chat.completions.create({
      model: LOCAL_MODEL,
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Say 'Hello' in one word." }
      ],
      temperature: 0.2,
    });
    
    const content = response.choices[0]?.message?.content;
    console.log(`   ✓ Response received:`);
    console.log(`   Content: "${content}"`);
    console.log(`   Full response keys: ${Object.keys(response.choices[0] || {}).join(', ')}`);
    console.log(`   Response type: ${typeof content}`);
    console.log(`   Response length: ${content?.length || 0}`);
    
    console.log("\n2. Testing JSON mode...");
    const jsonResponse = await client.chat.completions.create({
      model: LOCAL_MODEL,
      messages: [
        { role: "system", content: "You are a helpful assistant. Always return valid JSON." },
        { role: "user", content: 'Return JSON: {"test": "value"}' }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    
    const jsonContent = jsonResponse.choices[0]?.message?.content;
    console.log(`   ✓ JSON Response received:`);
    console.log(`   Content: "${jsonContent}"`);
    console.log(`   Content length: ${jsonContent?.length || 0}`);
    
    if (jsonContent) {
      try {
        const parsed = JSON.parse(jsonContent);
        console.log(`   ✓ Parsed JSON: ${JSON.stringify(parsed)}`);
      } catch (e) {
        console.log(`   ✗ Failed to parse as JSON: ${e}`);
      }
    }
    
    console.log("\n3. Testing context extraction prompt...");
    const extractResponse = await client.chat.completions.create({
      model: LOCAL_MODEL,
      messages: [
        { 
          role: "system", 
          content: `Extract construction project context from free text. Return JSON only matching:
{
  "category": "paint" | "laminate" | "bathroom" | "general",
  "area_m2": number (optional),
  "interior": boolean (optional)
}` 
        },
        { 
          role: "user", 
          content: 'Extract context from: "Make a dry wall for splitting 1 room into 2"' 
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });
    
    const extractContent = extractResponse.choices[0]?.message?.content;
    console.log(`   ✓ Extraction Response received:`);
    console.log(`   Content: "${extractContent}"`);
    console.log(`   Content length: ${extractContent?.length || 0}`);
    
    if (extractContent) {
      try {
        const parsed = JSON.parse(extractContent);
        console.log(`   ✓ Parsed extraction: ${JSON.stringify(parsed, null, 2)}`);
        if (!parsed.category) {
          console.log(`   ✗ WARNING: Missing 'category' field in response!`);
        }
      } catch (e) {
        console.log(`   ✗ Failed to parse as JSON: ${e}`);
      }
    } else {
      console.log(`   ✗ ERROR: Empty response from LLM!`);
    }
    
    console.log("\n4. Testing plan generation with simple prompt...");
    const planResponse = await client.chat.completions.create({
      model: LOCAL_MODEL,
      messages: [
        {
          role: "system",
          content: "You are a construction planner. Return JSON with steps array."
        },
        {
          role: "user",
          content: `Baseline steps: [{"id":"prep","title":"Prepare","dependsOn":[]},{"id":"work","title":"Do work","dependsOn":["prep"]}]

Return JSON: {"steps": [{"id":"step1","title":"Step 1","dependsOn":[],"rationale":"Because","confidence":0.7,"origin":"llm_add","citations":[],"risks":[]}], "notes": []}`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: 2000,
    });
    
    const planContent = planResponse.choices[0]?.message?.content;
    console.log(`   ✓ Plan Response received:`);
    console.log(`   Content: "${planContent}"`);
    console.log(`   Content length: ${planContent?.length || 0}`);
    console.log(`   Finish reason: ${planResponse.choices[0]?.finish_reason}`);
    console.log(`   Usage: ${JSON.stringify(planResponse.usage)}`);
    
    if (planContent && planContent !== "{}") {
      try {
        const parsed = JSON.parse(planContent);
        console.log(`   ✓ Parsed plan: ${JSON.stringify(parsed, null, 2)}`);
        if (parsed.steps && Array.isArray(parsed.steps)) {
          console.log(`   ✓ Has ${parsed.steps.length} steps`);
        } else {
          console.log(`   ✗ Missing steps array!`);
        }
      } catch (e) {
        console.log(`   ✗ Failed to parse as JSON: ${e}`);
      }
    } else {
      console.log(`   ✗ ERROR: Empty or invalid response!`);
    }
    
    console.log("\n=== TEST COMPLETE ===\n");
    
  } catch (error: any) {
    console.error("\n✗ ERROR during test:");
    console.error(`   Message: ${error?.message || error}`);
    console.error(`   Type: ${error?.constructor?.name || typeof error}`);
    if (error?.response) {
      console.error(`   Response status: ${error.response.status}`);
      console.error(`   Response data: ${JSON.stringify(error.response.data)}`);
    }
    if (error?.cause) {
      console.error(`   Cause: ${error.cause}`);
    }
    console.error(`   Stack: ${error?.stack}`);
    process.exit(1);
  }
}

testLLM();

