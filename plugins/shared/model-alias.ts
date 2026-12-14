const MODEL_ALIAS: Record<string, string> = {
	"claude-fable-5-1": "fable 5.1",
	"claude-fable-5-2": "fable 5.2",
	"claude-opus-5-5": "opus 5.5",
	"claude-sonnet-5-5": "sonnet 5.5",
	"claude-opus-4.8[1m]": "opus 4.8",
	"claude-opus-5[1m]": "opus 5",
	"claude-sonnet-5[1m]": "sonnet 5",
	"claude-lillypod-glm[1m]": "glm",
	"claude-lillypod-nemotron[1m]": "nemotron",
	"qwen3-8-27b-fp8": "qwen3 27b",
	"claude-haiku-4.5-20251001-v1": "haiku 4.5",
	"claude-opus-5-5[1m]": "opus 5.5",
	"claude-gpt-6-astra": "gpt6 astra",
	"claude-gpt-6-sol": "gpt6 sol",
	"claude-gpt-6-luna": "gpt6 luna",
};

/** Return the short display name for a model id, such as `sonnet 5.5`. */
export function modelAlias(id: string): string {
	return (
		MODEL_ALIAS[id] ??
		id
			.replace(/^claude-/, "")
			.replace(/\[1m\]$/, "")
			.replace(/-(\d+)-(\d+)/, " $1.$2")
	);
}

/** Letters and digits only, so `sonnet-5-5` and `sonnet 5.5` compare equal. */
function squash(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Return a subagent's display name: the agent name without its `plugin:` prefix, then the short
 * model name in parentheses, such as `fresh-reader (opus 5.5)`. `model` is a `provider/id` or a
 * bare id. The model is left out when unknown or when the agent is already named for it, as `glm` is.
 */
export function agentDisplay(agent: string, model?: string): string {
	const name = agent.slice(agent.lastIndexOf(":") + 1);
	if (!model) return name;
	const alias = modelAlias(model.slice(model.lastIndexOf("/") + 1));
	return squash(alias) === squash(name) ? name : `${name} (${alias})`;
}
