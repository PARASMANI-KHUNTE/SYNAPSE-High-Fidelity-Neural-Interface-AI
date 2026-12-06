import test from "node:test";
import assert from "node:assert/strict";

process.env.MONGO_URI ||= "mongodb://localhost:27017/synapse_test";
process.env.OLLAMA_BASE_URL ||= "http://localhost:11434";

const { sanitizeCode, getLanguageConfig } = await import("../src/routes/sandbox.js");

test("getLanguageConfig supports javascript and python variants and rejects unsupported languages", () => {
  assert.equal(getLanguageConfig("javascript")?.command, "node");
  assert.equal(getLanguageConfig("JS")?.command, "node");
  assert.equal(getLanguageConfig("node")?.command, "node");
  assert.equal(getLanguageConfig("python")?.command, "python3");
  assert.equal(getLanguageConfig("python3")?.image, "python:3.12-alpine");
  assert.equal(getLanguageConfig("py")?.ext, "py");
  assert.equal(getLanguageConfig("ruby"), null);
});

test("sanitizeCode preserves legitimate relative paths in strings", () => {
  const code = 'const helper = "../utils/helper.js"; console.log(helper);';
  const sanitized = sanitizeCode(code, "javascript");
  assert.equal(sanitized, code);
});

test("sanitizeCode blocks dangerous global/process/import patterns", () => {
  const payloads = [
    "globalThis['process'].exit(1)",
    'globalThis["require"]("fs")',
    "Object.getOwnPropertyDescriptor(globalThis, 'process')",
    "process.binding('fs')",
    "import('fs').then(console.log)",
    "require('child_process')"
  ];

  for (const payload of payloads) {
    const sanitized = sanitizeCode(payload, "javascript");
    assert.ok(sanitized.includes("[BLOCKED]"), `Expected [BLOCKED] in: ${sanitized}`);
  }
});
