import fs from "fs/promises";
import path from "path";
import fetch from "node-fetch";

const OLLAMA = process.env['OLLAMA_BASE'] || "http://localhost:11434";
const EMBED_MODEL = process.env['EMBED_MODEL'] || "nomic-embed-text";
// Resolve relative to project root
// When running from server directory: go up one level; when compiled: __dirname is server/dist/src/rag, go up 4 levels
let PROJECT_ROOT: string;
if (__dirname.includes("dist")) {
  PROJECT_ROOT = path.resolve(__dirname, "../../../..");
} else {
  PROJECT_ROOT = path.resolve(__dirname, "../..");
  // If we're in server/src/rag, try going up from process.cwd() if we're in server directory
  const cwd = process.cwd();
  if (cwd.endsWith("server") || cwd.endsWith("server/")) {
    PROJECT_ROOT = path.resolve(cwd, "..");
  }
}
const KB_IDX = path.join(PROJECT_ROOT, "kb.index.json");

type KBEntry = { id: string; title: string; tags: string[]; text: string; embedding: number[] };

function cosine(a:number[], b:number[]) {
  let d=0, na=0, nb=0;
  for (let i=0;i<a.length;i++){ d+=a[i]*b[i]; na+=a[i]*a[i]; nb+=b[i]*b[i]; }
  return d / (Math.sqrt(na)*Math.sqrt(nb) || 1);
}

async function embed(query: string) {
  try {
    const r = await fetch(`${OLLAMA}/api/embeddings`, {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ model: EMBED_MODEL, prompt: query })
    });
    
    if (!r.ok) {
      const errorText = await r.text();
      throw new Error(`Ollama embeddings API error (${r.status}): ${errorText}`);
    }
    
    const j = await r.json();
    
    if (!j.embedding || !Array.isArray(j.embedding)) {
      console.error(`✗ Invalid embedding response from Ollama: ${JSON.stringify(j)}`);
      throw new Error(`Ollama returned invalid embedding format. Expected array, got: ${typeof j.embedding}`);
    }
    
    return j.embedding as number[];
  } catch (error: any) {
    console.error(`✗ Failed to generate embedding for query: "${query.substring(0, 50)}..."`);
    console.error(`  Error: ${error?.message || error}`);
    throw error;
  }
}

export async function retrieveRelevant(query: string, k = 8): Promise<KBEntry[]> {
  console.log(`  Retrieving KB entries for query: "${query.substring(0, 100)}${query.length > 100 ? '...' : ''}"`);
  
  const raw = await fs.readFile(KB_IDX, "utf8").catch(()=> "[]");
  const kb: KBEntry[] = JSON.parse(raw);
  
  if (!kb.length) {
    console.log(`  ✗ No KB entries found (index file: ${KB_IDX})`);
    return [];
  }
  
  console.log(`  Found ${kb.length} entries in KB index`);
  console.log(`  Generating embedding for query...`);
  
  let q: number[];
  try {
    q = await embed(query);
    console.log(`  ✓ Query embedding generated (${q.length} dimensions)`);
  } catch (error: any) {
    console.error(`  ✗ Failed to generate embedding: ${error?.message || error}`);
    console.log(`  ⚠️ Returning empty results (embedding failed)`);
    return [];
  }
  
  console.log(`  Computing similarity scores...`);
  const scored = kb
    .map(e => ({...e, score: cosine(q, e.embedding)}))
    .sort((a,b)=> b.score - a.score)
    .slice(0, k);
  
  if (scored.length > 0) {
    console.log(`  ✓ Top matches:`);
    scored.forEach((e, i) => {
      console.log(`    ${i + 1}. ${e.title} (${(e.score * 100).toFixed(1)}% similarity)`);
    });
  }
  
  return scored;
}

