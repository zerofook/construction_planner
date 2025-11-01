import fs from "fs/promises";
import path from "path";
import matter from "gray-matter";
import fetch from "node-fetch";

const OLLAMA = process.env['OLLAMA_BASE'] || "http://localhost:11434";
const EMBED_MODEL = process.env['EMBED_MODEL'] || "nomic-embed-text";
// Resolve relative to project root (one level up from server directory where script runs)
const PROJECT_ROOT = path.resolve(process.cwd(), "..");
const KB_DIR = path.join(PROJECT_ROOT, "kb");
const OUT = path.join(PROJECT_ROOT, "kb.index.json");

async function walk(dir: string, out: string[] = []): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (e.isFile() && p.endsWith(".md")) out.push(p);
  }
  return out;
}

async function embed(text: string) {
  const r = await fetch(`${OLLAMA}/api/embeddings`, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({ model: EMBED_MODEL, prompt: text })
  });
  const j = await r.json();
  return j.embedding as number[];
}

(async () => {
  const files = await walk(KB_DIR);
  if (!files.length) {
    console.warn("No kb/*.md found. Create notes first.");
    await fs.writeFile(OUT, "[]");
    return;
  }
  const entries: any[] = [];
  for (const file of files) {
    const raw = await fs.readFile(file, "utf8");
    const { content, data } = matter(raw);
    const text = content.replace(/\s+/g, " ").slice(0, 4000); // simple chunk
    const vec = await embed(text);
    entries.push({
      id: file, title: data['title'] || path.basename(file), tags: data['tags'] || [],
      region: data['region'] || null, text, embedding: vec
    });
  }
  await fs.writeFile(OUT, JSON.stringify(entries, null, 2));
  console.log(`Indexed ${entries.length} notes -> kb.index.json`);
})().catch(err => { console.error(err); process.exit(1); });

