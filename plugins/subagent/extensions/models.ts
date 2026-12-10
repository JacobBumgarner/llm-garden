/**
 * Model aliases shared with Claude Code agent files. An agent's `model:` line
 * and the `model` field on `start` accept `haiku`, `sonnet`, `opus`, `fable`,
 * or `inherit`, the values Claude Code accepts, and resolve here to the
 * `provider/id` pi runs. Any other value passes through as a pi model pattern.
 * Imports nothing from pi packages.
 */

/** The model each alias runs. Edit this table when the roster changes. */
export const MODEL_ALIASES: Readonly<Record<string, string>> = {
	haiku: "anthropic/claude-haiku-5-5",
	sonnet: "anthropic/claude-sonnet-5-5",
	opus: "lilly-code/claude-opus-5-5[1m]",
	fable: "anthropic/claude-fable-5-2",
};

/** Resolve an alias to its `provider/id`. `inherit` or an empty value yields undefined, so the run takes the orchestrator's model. */
export function resolveModel(value: unknown): string | undefined {
	if (typeof value !== "string") return undefined;
	const trimmed = value.trim();
	if (!trimmed || trimmed === "inherit") return undefined;
	return MODEL_ALIASES[trimmed.toLowerCase()] ?? trimmed;
}
