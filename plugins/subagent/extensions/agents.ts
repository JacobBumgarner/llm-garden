/**
 * Agent discovery and configuration. Agent files use the Claude Code format:
 * frontmatter with `name`, `description`, and optional `tools` and `model`,
 * and a body that becomes the system prompt. Agents in another plugin's
 * `agents/` directory are named `{plugin}:{name}`, the way Claude Code names
 * plugin agents, so one skill can name them the same in both hosts.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG_DIR_NAME, getAgentDir, parseFrontmatter } from "@earendil-works/pi-coding-agent";
import { resolveModel } from "./models.ts";

const PLUGIN_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Agents shipped with this plugin, at `plugins/subagent/agents/`. */
const BUNDLED_AGENTS_DIR = path.join(PLUGIN_DIR, "agents");

/** The `plugins/` directory, whose other plugins may ship an `agents/` directory. */
export const PLUGINS_DIR = path.dirname(PLUGIN_DIR);

export type AgentScope = "user" | "project" | "both";

export interface AgentConfig {
	name: string;
	description: string;
	tools?: string[];
	model?: string;
	systemPrompt: string;
	source: "user" | "project";
	filePath: string;
}

export interface AgentDiscoveryResult {
	agents: AgentConfig[];
	projectAgentsDir: string | null;
}

/**
 * Raw agent frontmatter. Values are `unknown` because `parseFrontmatter` runs a
 * real YAML parser, so any scalar or collection can appear here.
 *
 * A type alias rather than an interface: `parseFrontmatter` constrains its
 * parameter to `Record<string, unknown>`, and only an alias picks up the
 * implicit index signature that satisfies it.
 */
type AgentFrontmatter = {
	name?: unknown;
	description?: unknown;
	tools?: unknown;
	model?: unknown;
};

/**
 * Normalize a frontmatter `tools` value to a list of tool names.
 *
 * Both spellings are valid YAML and both are in use:
 *
 *     tools: read, bash        # string
 *     tools: [read, bash]      # array
 *
 * so accept either. Anything else (a number, a map, a nested list) yields no
 * tools rather than throwing: this runs inside agent discovery, where a single
 * bad file must not take down every other agent in the same directory.
 */
function parseToolList(value: unknown): string[] | undefined {
	const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
	const tools = raw
		.filter((t): t is string => typeof t === "string")
		.map((t) => t.trim())
		.filter(Boolean);
	return tools.length > 0 ? tools : undefined;
}

/** Load every agent file in `dir`, each named `{prefix}{name}`. */
function loadAgentsFromDir(dir: string, source: "user" | "project", prefix = ""): AgentConfig[] {
	const agents: AgentConfig[] = [];

	if (!fs.existsSync(dir)) {
		return agents;
	}

	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(dir, { withFileTypes: true });
	} catch {
		return agents;
	}

	for (const entry of entries) {
		if (!entry.name.endsWith(".md")) continue;
		if (!entry.isFile() && !entry.isSymbolicLink()) continue;

		const filePath = path.join(dir, entry.name);
		let content: string;
		try {
			content = fs.readFileSync(filePath, "utf-8");
		} catch {
			continue;
		}

		const { frontmatter, body } = parseFrontmatter<AgentFrontmatter>(content);

		if (typeof frontmatter.name !== "string" || typeof frontmatter.description !== "string") {
			continue;
		}

		agents.push({
			name: `${prefix}${frontmatter.name}`,
			description: frontmatter.description,
			tools: parseToolList(frontmatter.tools),
			model: resolveModel(frontmatter.model),
			systemPrompt: body,
			source,
			filePath,
		});
	}

	return agents;
}

function isDirectory(p: string): boolean {
	try {
		return fs.statSync(p).isDirectory();
	} catch {
		return false;
	}
}

function findNearestProjectAgentsDir(cwd: string): string | null {
	let currentDir = cwd;
	while (true) {
		const candidate = path.join(currentDir, CONFIG_DIR_NAME, "agents");
		if (isDirectory(candidate)) return candidate;

		const parentDir = path.dirname(currentDir);
		if (parentDir === currentDir) return null;
		currentDir = parentDir;
	}
}

/** Load the agents of every plugin under `pluginsDir` except this one, each named `{plugin}:{name}`. */
export function loadPluginAgents(pluginsDir: string = PLUGINS_DIR): AgentConfig[] {
	let entries: fs.Dirent[];
	try {
		entries = fs.readdirSync(pluginsDir, { withFileTypes: true });
	} catch {
		return [];
	}
	return entries
		.filter((entry) => entry.isDirectory() && path.join(pluginsDir, entry.name) !== PLUGIN_DIR)
		.sort((a, b) => a.name.localeCompare(b.name))
		.flatMap((entry) => loadAgentsFromDir(path.join(pluginsDir, entry.name, "agents"), "user", `${entry.name}:`));
}

/**
 * "User" scope is the bundled agents, other plugins' agents, and
 * `~/.pi/agent/agents`. Later dirs win on a name collision, so a user file
 * overrides a bundled one of the same name.
 */
function loadUserAgents(): AgentConfig[] {
	const userDir = path.join(getAgentDir(), "agents");
	return [...loadAgentsFromDir(BUNDLED_AGENTS_DIR, "user"), ...loadPluginAgents(), ...loadAgentsFromDir(userDir, "user")];
}

export function discoverAgents(cwd: string, scope: AgentScope): AgentDiscoveryResult {
	const projectAgentsDir = findNearestProjectAgentsDir(cwd);

	const userAgents = scope === "project" ? [] : loadUserAgents();
	const projectAgents = scope === "user" || !projectAgentsDir ? [] : loadAgentsFromDir(projectAgentsDir, "project");

	const agentMap = new Map<string, AgentConfig>();

	if (scope === "both") {
		for (const agent of userAgents) agentMap.set(agent.name, agent);
		for (const agent of projectAgents) agentMap.set(agent.name, agent);
	} else if (scope === "user") {
		for (const agent of userAgents) agentMap.set(agent.name, agent);
	} else {
		for (const agent of projectAgents) agentMap.set(agent.name, agent);
	}

	return { agents: Array.from(agentMap.values()), projectAgentsDir };
}

/** One line per agent, `name: description`, for tool descriptions and error messages. */
export function describeAgents(agents: AgentConfig[]): string {
	if (agents.length === 0) return "none";
	return agents.map((a) => `${a.name}: ${a.description}`).join("; ");
}
