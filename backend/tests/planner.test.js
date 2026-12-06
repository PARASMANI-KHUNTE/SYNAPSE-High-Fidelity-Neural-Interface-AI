import test from "node:test";
import assert from "node:assert/strict";
import { decompose } from "../src/agent/planner.js";

test("planner.decompose returns non-agentic for empty message", async () => {
  const plan = await decompose({ message: "   " });
  assert.equal(plan.isAgentic, false);
  assert.deepEqual(plan.tasks, []);
});

test("planner.decompose routes git inspection prompts", async () => {
  const statusPlan = await decompose({ message: "check git status" });
  assert.equal(statusPlan.isAgentic, true);
  assert.equal(statusPlan.tasks[0].tool, "git");
  assert.equal(statusPlan.tasks[0].params.action, "status");

  const branchPlan = await decompose({ message: "what branch am i on" });
  assert.equal(branchPlan.tasks[0].tool, "git");
  assert.equal(branchPlan.tasks[0].params.action, "branch");

  const logPlan = await decompose({ message: "show git log" });
  assert.equal(logPlan.tasks[0].tool, "git");
  assert.equal(logPlan.tasks[0].params.action, "log");

  const diffPlan = await decompose({ message: "show git diff" });
  assert.equal(diffPlan.tasks[0].tool, "git");
  assert.equal(diffPlan.tasks[0].params.action, "diff");
});

test("planner.decompose routes system status and memory usage to process tool", async () => {
  const statusPlan = await decompose({ message: "show system status" });
  assert.equal(statusPlan.isAgentic, true);
  assert.equal(statusPlan.tasks[0].tool, "process");
  assert.equal(statusPlan.tasks[0].params.action, "status");

  const memoryPlan = await decompose({ message: "check memory usage" });
  assert.equal(memoryPlan.isAgentic, true);
  assert.equal(memoryPlan.tasks[0].tool, "process");
  assert.equal(memoryPlan.tasks[0].params.action, "status");
});

test("planner.decompose routes filesystem list and browser fetch", async () => {
  const fsPlan = await decompose({ message: "list files in src" });
  assert.equal(fsPlan.isAgentic, true);
  assert.equal(fsPlan.tasks[0].tool, "filesystem");
  assert.equal(fsPlan.tasks[0].params.action, "list");
  assert.equal(fsPlan.tasks[0].params.path, "src");

  const browserPlan = await decompose({ message: "open website https://example.com" });
  assert.equal(browserPlan.isAgentic, true);
  assert.equal(browserPlan.tasks[0].tool, "browser");
  assert.equal(browserPlan.tasks[0].params.url, "https://example.com");
});
