import { randomBytes } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { AgentError, validateRequest, type AgentAttempt, type AgentName, type AgentRequest, type Executor } from "./contract.ts";
import { AgentCallError, callIdentifier, recordAgentCall, unknownCallValue, type AgentCall, type CallRoute, type CallTarget, type CallValue } from "../project/agent-calls.ts";
import { findProject, openRepo, statsRepo, type Repo } from "../project/harness.ts";
import { validTeamName } from "../team/model.ts";
import { loadTeamMember, safeTeamPath } from "../team/store.ts";
import { roleContext, teamRoleInstructions } from "../team/instructions.ts";
import { resolveTeamSettings, type TeamExecutionSettings } from "../core/worker-tiers.ts";

const projectId = /^P\d{3}$/;
const backlogId = /^BL\d{6}_\d{2}$/;
function invalidScope(): never {
  throw new AgentError("invalid_request", "호출 범위는 확인된 프로젝트·태스크 또는 백로그여야 한다", { started: false });
}
function isFile(path: string): boolean { return lstatSync(path, { throwIfNoEntry: false })?.isFile() === true; }

function targetIn(repo: Repo, directory: string, task: string | null): CallTarget {
  const root = realpathSync.native(repo.root);
  const marker = directory.startsWith("projects/") ? "PROJECT.md" : "BACKLOG.md";
  if (!isFile(safeTeamPath(root, `${directory}/${marker}`))) return invalidScope();
  if (task !== null) {
    if (marker !== "PROJECT.md" || !/^T\d{2}$/.test(task)) return invalidScope();
    const tasks = safeTeamPath(root, `${directory}/tasks`, true);
    const matches = readdirSync(tasks).filter((name) => name.startsWith(`${task}_`));
    if (matches.length !== 1 || !isFile(safeTeamPath(root, `${directory}/tasks/${matches[0]}/TASK.md`))) return invalidScope();
  }
  return { root, directory, task };
}

export function namedCallTarget(repo: Repo, selector: string, task: string | null): CallTarget {
  const id = selector.toUpperCase();
  if (projectId.test(id)) {
    const ref = findProject(repo, id);
    return targetIn(statsRepo(repo, ref), `projects/${ref.dir}`, task);
  }
  if (!backlogId.test(id) || task !== null) return invalidScope();
  const root = safeTeamPath(repo.root, "backlogs", true);
  const options = readdirSync(root).filter((name) => name.startsWith(`${id}_`));
  if (options.length !== 1) return invalidScope();
  return targetIn(repo, `backlogs/${options[0]}`, null);
}

export function automaticCallTarget(cwd: string, scope?: string, task?: string, artifact?: string): CallTarget | undefined {
  try {
    if (task !== undefined && scope === undefined) return invalidScope();
    if (artifact && !artifact.split(sep).some((part) => part === "projects" || part === "backlogs")) return undefined;
    const repo = openRepo(artifact === undefined ? cwd : dirname(artifact));
    if (scope !== undefined) return namedCallTarget(repo, scope, task?.toUpperCase() ?? null);
    const path = realpathSync.native(artifact ?? cwd);
    const [parent, name, tasks, taskDir] = relative(realpathSync.native(repo.root), path).split(sep);
    if (name && parent === "backlogs" && /^BL\d{6}_\d{2}_/.test(name)) return targetIn(repo, `backlogs/${name}`, null);
    if (name && parent === "projects" && /^P\d{3}_/.test(name)) {
      const id = tasks === "tasks" ? /^T\d{2}(?=_)/.exec(taskDir ?? "")?.[0] ?? null : null;
      return artifact ? targetIn(repo, `projects/${name}`, id) : namedCallTarget(repo, name.slice(0, 4), id);
    }
    // A review is owned by its target checkout; an unrelated artifact does not inherit the calling worktree.
    if (artifact) return undefined;
    const id = /^project\/(P\d{3})$/.exec(repo.branch)?.[1];
    if (!id) return undefined;
    const ref = findProject(repo, id);
    const directory = `projects/${ref.dir}`;
    const text = readFileSync(safeTeamPath(repo.root, `${directory}/PROJECT.md`), "utf8");
    const active = [...text.matchAll(/^\| (T\d{2}) \|[^\n]*?\| 진행 \|/gm)];
    return targetIn(repo, directory, active.length === 1 ? active[0]![1]! : null);
  } catch {
    if (scope !== undefined || task !== undefined) return invalidScope();
    return undefined;
  }
}

/** A team member resolved for one call: the definition actually loaded and the tier settings per engine. */
export interface CallAgent {
  name: string;
  /** SHA256 of the LF-normalised definition — the same value as the start fingerprint. */
  hash: string;
  /** Delivered role definition, common instructions, and role memory. */
  body: string;
  settings: Record<AgentName, TeamExecutionSettings>;
}

function rejectCall(message: string): never {
  throw new AgentError("invalid_request", message, { started: false });
}

/**
 * `--call-agent` applies a member, not a label: the scope's working-tree team source is read strictly once
 * (body and fingerprint from the same parse) and the tier settings are resolved before anything runs.
 */
export function resolveCallAgent(value: string | undefined, target: CallTarget | undefined): CallAgent | undefined {
  if (value === undefined) return undefined;
  if (!validTeamName(value) || !target) rejectCall("--call-agent에는 호출 범위와 유효한 팀 구성원 이름이 필요하다");
  try {
    const member = loadTeamMember(target.root, value);
    return { name: member.name, hash: member.hash, body: teamRoleInstructions(member, roleContext(target.root, member.name)),
      settings: { claude: resolveTeamSettings("claude", member.tier), codex: resolveTeamSettings("codex", member.tier) } };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return rejectCall(`--call-agent ${value}: 저장소 팀 원본에서 구성원 정의나 등급 설정을 읽지 못했다(${detail}). 팀 구성원 이름을 확인하거나 --call-agent 없이 실행한다`);
  }
}

/** Body first, then the request; a body without a final newline still gets one blank line. */
export function withDefinition(body: string, prompt: string): string {
  return `${body}${body.endsWith("\n") ? "\n" : "\n\n"}${prompt}`;
}

/** The member's tier for this engine; an engine that cannot carry effort would leave an unapplied definition on record. */
export function memberSettings(agent: CallAgent, executor: Executor): TeamExecutionSettings {
  if (!executor.capabilities.effort || !executor.capabilities.models) {
    rejectCall(`--call-agent는 model·effort를 실을 수 있는 실행기에서만 쓴다(${executor.agent}/${executor.mode}는 지원하지 않는다). 대안: --agent claude|codex --mode p --call-agent ${agent.name}`);
  }
  return agent.settings[executor.agent];
}

/** `agent run`: explicit --model/--effort win per field; the body is the system prompt where supported, else prefixed. */
export function memberRequest(request: AgentRequest, executor: Executor, agent: CallAgent): AgentRequest {
  const tier = memberSettings(agent, executor);
  const system = executor.capabilities.systemPrompt;
  return validateRequest({
    ...request,
    prompt: system ? request.prompt : withDefinition(agent.body, request.prompt),
    systemPrompt: system ? agent.body : undefined,
    model: request.model ?? tier.model,
    effort: request.effort ?? tier.effort,
  });
}

function identifier(value: string | null | undefined, source: "requested" | "host"): CallValue<string> {
  return callIdentifier(value) ? { value, source } : unknownCallValue;
}

function amount(value: number | null | undefined): CallValue<number> {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? { value, source: "tool" } : unknownCallValue;
}

export function observedAgentCall(target: CallTarget, attempt: AgentAttempt, route: CallRoute, callAgent?: string, replacement: string | null = null, definition?: string): AgentCall {
  const { agent, error, at, usage } = attempt;
  return {
    version: 1, id: randomBytes(16).toString("hex"), at, task: target.task, agent: callAgent ?? agent,
    engine: agent, route,
    status: error === null ? "completed" : error === "cancelled" || error === "timeout" ? "interrupted" : "failed",
    reason: error, replacement_reason: replacement,
    model: { requested: identifier(attempt.requestedModel, "requested"), actual: identifier(attempt.reportedModel, "host") },
    effort: { requested: identifier(attempt.requestedEffort, "requested"), actual: identifier(attempt.reportedEffort, "host") },
    duration_ms: amount(attempt.durationMs),
    tokens: { input: amount(usage?.input_tokens), output: attempt.totalTokens === null ? amount(usage?.output_tokens) : unknownCallValue, total: amount(attempt.totalTokens) },
    ref: null,
    ...(definition ? { definition } : {}),
  };
}

export function tryRecordCall(target: CallTarget, call: AgentCall): boolean {
  try { recordAgentCall(target, call, { applyDefinition: true }); return true; }
  catch (error) {
    const detail = error instanceof AgentCallError ? ` (${error.message})` : "";
    process.stderr.write(`pace: 경고: 에이전트 호출 기록에 실패했다${detail}. 호출·검토 결과는 계속 반환한다.\n`);
    return false;
  }
}

export function callCancellation(): { signal: AbortSignal; release: () => void } {
  const controller = new AbortController();
  const abort = () => controller.abort();
  process.once("SIGINT", abort);
  process.once("SIGTERM", abort);
  return { signal: controller.signal, release() { process.off("SIGINT", abort); process.off("SIGTERM", abort); } };
}
