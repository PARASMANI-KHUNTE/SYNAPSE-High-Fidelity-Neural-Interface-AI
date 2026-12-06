import test from "node:test";
import assert from "node:assert/strict";

process.env.MONGO_URI ||= "mongodb://localhost:27017/synapse_test";
process.env.OLLAMA_BASE_URL ||= "http://localhost:11434";

const { hasFreshnessIntent, requiresLiveData } = await import("../src/routes/chat.js");

test("general prompts with 'new', 'current', or 'global' do not trigger live data gate", () => {
  const generalPrompts = [
    "create a new React hook for debouncing",
    "explain current closures in JavaScript",
    "how does global state management work in React",
    "what are the top 5 array methods in JavaScript"
  ];

  for (const prompt of generalPrompts) {
    assert.equal(hasFreshnessIntent(prompt), false, `Unexpected freshness intent for: ${prompt}`);
    assert.equal(requiresLiveData(prompt), false, `Unexpected live data requirement for: ${prompt}`);
  }
});

test("explicit news, live search, and release prompts trigger live data routing", () => {
  const livePrompts = [
    "what is the latest world news today",
    "show breaking headlines",
    "new movie releases this week",
    "current stock price of AAPL",
    "search the web for TypeScript 6"
  ];

  for (const prompt of livePrompts) {
    assert.equal(requiresLiveData(prompt), true, `Expected live data requirement for: ${prompt}`);
  }
});
