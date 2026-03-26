/**
 * Run with: npx ts-node --compiler-options '{"module":"CommonJS"}' src/lib/efficiency.test.ts
 * Or from project root: node -r esbuild-register src/lib/efficiency.test.ts (if you have esbuild-register)
 * Simplest: run the assertions in a Node script or in your test runner.
 */
import { rateProteinEfficiency, MAX_CAP, runEfficiencyAssertions } from "./efficiency";

function runTests(): void {
  runEfficiencyAssertions();
  console.log("All runEfficiencyAssertions passed.");

  const E_target = 6;
  const r = rateProteinEfficiency({ calories: 100, proteinG: 10, E_target });
  if (r.normalized === null || r.normalized > 2) throw new Error("normalized should be <= 2");
  console.log("Manual checks passed.");
}

runTests();
