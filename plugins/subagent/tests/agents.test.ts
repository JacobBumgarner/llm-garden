import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import { discoverAgents, loadPluginAgents, PLUGINS_DIR } from "../extensions/agents.ts";
import { MODEL_ALIASES, resolveModel } from "../extensions/models.ts";

const RUBATO = ["critic", "editor", "fresh-reader", "implementer", "organizer", "recon", "reviewer", "series-reviewer"].map((n) => `rubato:${n}`);

test("the rubato agents are discovered as rubato:name with their models resolved", () => {
	const agents = loadPluginAgents(PLUGINS_DIR).filter((agent) => agent.name.startsWith("rubato:"));
	assert.deepEqual(
		agents.map((agent) => agent.name).sort(),
		RUBATO,
	);
	for (const agent of agents) {
		assert.ok(agent.description.length > 20, `${agent.name} has a description`);
		assert.ok(Object.values(MODEL_ALIASES).includes(agent.model ?? ""), `${agent.name} runs an aliased model, got ${agent.model}`);
		assert.ok(agent.systemPrompt.trim().length > 100, `${agent.name} has a body`);
	}
	const names = discoverAgents(process.cwd(), "user").agents.map((agent) => agent.name);
	for (const name of RUBATO) assert.ok(names.includes(name), `${name} is in user scope`);
});

test("plugin agents take the plugin dir name as prefix and skip files without frontmatter", () => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "plugins-test-"));
	try {
		fs.mkdirSync(path.join(root, "alpha", "agents"), { recursive: true });
		fs.mkdirSync(path.join(root, "beta"));
		fs.writeFileSync(path.join(root, "alpha", "agents", "scout.md"), "---\nname: scout\ndescription: Look around.\nmodel: haiku\n---\nLook.\n");
		fs.writeFileSync(path.join(root, "alpha", "agents", "notes.md"), "No frontmatter.\n");
		const agents = loadPluginAgents(root);
		assert.deepEqual(
			agents.map((agent) => [agent.name, agent.model]),
			[["alpha:scout", MODEL_ALIASES.haiku]],
		);
	} finally {
		fs.rmSync(root, { recursive: true, force: true });
	}
});

test("resolveModel maps aliases, passes patterns through, and leaves inherit to the orchestrator", () => {
	assert.equal(resolveModel("opus"), MODEL_ALIASES.opus);
	assert.equal(resolveModel(" Sonnet "), MODEL_ALIASES.sonnet);
	assert.equal(resolveModel("lilly-code/claude-lillypod-glm[1m]"), "lilly-code/claude-lillypod-glm[1m]");
	assert.equal(resolveModel("inherit"), undefined);
	assert.equal(resolveModel(""), undefined);
	assert.equal(resolveModel(undefined), undefined);
});
