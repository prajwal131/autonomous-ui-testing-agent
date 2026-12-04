import { runAgent } from "../src/orchestrator.mjs";

const policyArg = process.argv.find((argument) => argument.startsWith("--policy="));
const policy = policyArg ? policyArg.split("=")[1] : process.env.AGENT_POLICY;

const run = await runAgent({ policy });

if (run.fatalError) {
  console.error(`\nAgent could not run: ${run.fatalError}`);
  console.error(`See ${run.reportPath}`);
  process.exitCode = 1;
} else if (run.summary.failed > 0) {
  console.error(`\n${run.summary.failed} scenario(s) failed.`);
  console.error(`Report: ${run.reportPath}`);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${run.summary.total} scenario(s) passed.`);
  console.log(`Report: ${run.reportPath}`);
}
