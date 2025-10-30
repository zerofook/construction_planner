/**
 * Safe numeric expression evaluator
 * Only allows simple arithmetic operations and known identifiers
 */
export function evalExpr(expr: string, ctx: Record<string, number>): number {
  // Replace identifiers with their values, defaulting to 0 for unknown identifiers
  const safe = expr.replace(/[a-zA-Z_]\w*/g, (id) => {
    return id in ctx ? String(ctx[id]) : '0';
  });
  
  // Only allow safe characters: numbers, operators, parentheses, and Math functions
  if (!/^[0-9+\-*/.()\s,Math\.sqrt]*$/.test(safe)) {
    throw new Error(`Unsafe expression: ${expr}`);
  }
  
  try {
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${safe});`)();
  } catch (error) {
    throw new Error(`Failed to evaluate expression "${expr}": ${error}`);
  }
}
