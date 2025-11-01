import { Router } from "express";
import { planFromDescriptionHybrid } from "../services/plan-hybrid";

const router = Router();

router.post("/freeform", async (req, res) => {
  const startTime = Date.now();
  try {
    const { description } = req.body || {};
    
    console.log("\n=== FREE-FORM PLAN REQUEST ===");
    console.log(`Description: "${description}"`);
    console.log(`Description length: ${description?.length || 0} chars`);
    
    if (!description || typeof description !== "string" || description.trim().length < 8) {
      console.log("❌ Validation failed: description too short or missing");
      return res.status(400).json({ error: "description is required (min 8 chars)" });
    }

    console.log("✓ Validation passed, starting hybrid planning...");
    const data = await planFromDescriptionHybrid(description);
    
    const duration = Date.now() - startTime;
    console.log("\n=== PLAN GENERATED ===");
    console.log(`Duration: ${duration}ms`);
    console.log(`Category: ${data.context.category}`);
    console.log(`Template matched: ${data.baselineChoice?.matched ? 'Yes' : 'No'}`);
    console.log(`KB notes used: ${data.notesUsed.length}`);
    console.log(`Plan steps: ${data.plan.steps.length}`);
    console.log(`Totals: ${data.plan.totals?.durationH || 0}h, $${data.plan.totals?.cost || 0}`);
    console.log("========================\n");
    
    res.json(data);
  } catch (e: any) {
    const duration = Date.now() - startTime;
    console.error("\n❌ ERROR in free-form planning:");
    console.error(`Duration: ${duration}ms`);
    console.error(`Error: ${e?.message || e}`);
    console.error(`Stack: ${e?.stack}`);
    console.error("========================\n");
    res.status(500).json({ error: "failed_to_generate_plan", details: e?.message });
  }
});

export default router;

