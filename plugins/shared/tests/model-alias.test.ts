import assert from "node:assert/strict";
import { test } from "node:test";
import { agentDisplay, modelAlias } from "../model-alias.ts";

test("a table hit returns the short name", () => {
	assert.equal(modelAlias("claude-sonnet-5-5"), "sonnet 5.5");
	assert.equal(modelAlias("claude-lillypod-glm[1m]"), "glm");
});

test("an unknown id drops the claude prefix, the 1m suffix, and dots the version", () => {
	assert.equal(modelAlias("claude-haiku-9-2"), "haiku 9.2");
	assert.equal(modelAlias("claude-newthing[1m]"), "newthing");
	assert.equal(modelAlias("gpt-x"), "gpt-x");
});

test("agentDisplay drops the plugin prefix and adds the short model", () => {
	assert.equal(agentDisplay("rubato:fresh-reader", "lilly-code/claude-opus-5-5[1m]"), "fresh-reader (opus 5.5)");
	assert.equal(agentDisplay("rubato:recon", "claude-haiku-5-5"), "recon (haiku 5.5)");
	assert.equal(agentDisplay("rubato:critic"), "critic");
});

test("agentDisplay leaves the model out when the agent is named for it", () => {
	assert.equal(agentDisplay("glm", "lilly-code/claude-lillypod-glm[1m]"), "glm");
	assert.equal(agentDisplay("sonnet-5-5", "anthropic/claude-sonnet-5-5"), "sonnet-5-5");
});
