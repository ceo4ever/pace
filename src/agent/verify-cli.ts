import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { proofScopeIssues, reviewerLineIssues, reviewHash } from "../project/pre-review.ts";
import { matchesPermissionBasis, parseGrantedPermission, samePermission } from "../project/review-permission.ts";
import type { AgentCall } from "../project/agent-calls.ts";
import { utf8 } from "../project/handoff-files.ts";
import { AgentError, errorPayload, type Executor } from "./contract.ts";
import { automaticCallTarget, callCancellation, observedAgentCall, resolveCallAgent, tryRecordCall } from "./call-context.ts";
import {
  acquireLock, appendLedger, LedgerError, nextRecordName, orphanRecords, parseVerdict, readLedger, recordReviewCall, reviewHistory,
  lineDiff, reviewUsage, targetName, textHash, validCrossUnavailable, validDiagnosisLink, validFollowup, voidedRecords, type LedgerEntry, type ReviewEntry,
} from "./review-log.ts";
import { checkOut, readReviewRecord, realTarget } from "./review-files.ts";
import { recordedStage, reviewScope, type ReviewScope } from "./review-scope.ts";
import { crossVerify, type Rereview, type VerifyKind } from "./verify.ts";
import { assessStructuredReview, effectiveBlocking, evidenceGaps, hasStructuredReviewFence, isStructuredStage, type StructuredAssessment } from "./structured-review.ts";
import { recurringReviewSignals, reviewFailureSignal } from "./review-signals.ts";
import { matchingCriteria, postTargetIssue, postTaskContract, reviewCriteria } from "./review-criteria.ts";

export interface VerifyCliDeps {
  executors: () => Executor[];
  write: (text: string) => void;
  now?: () => Date;
}

export const VERIFY_USAGE = "pace agent verify --author-agent claude|codex --target <산출물 파일> (--purpose <글>|--purpose-file <파일>) [--kind goal|task] [--allow-same-provider] [--out <기록 파일>]";
function req(value: string | undefined, usage: string): string {
  if (value === undefined || value === "") throw new AgentError("invalid_request", `인자가 부족하다 — ${usage}`);
  return value;
}

/** 같은 폴더 임시 파일에 쓴 뒤 rename으로 이름을 바꿔 끼운다 — 기존 파일(링크·하드링크로 이어진 다른 파일 포함)의 내용을 고치지 않는다 */
function writeOrLedgerError(file: string, text: string, what: string): void {
  const tmp = join(dirname(file), `.${basename(file)}.${process.pid}.${Date.now()}.tmp`);
  try {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(tmp, text, { flag: "wx" });
    renameSync(tmp, file);
  } catch (error) {
    try { rmSync(tmp, { force: true }); } catch { /* 임시 파일 정리 실패는 무시 */ }
    throw new LedgerError(`${what}을 쓰지 못했다: ${file} — ${(error as Error).message}`);
  }
}

/** 기록 자리를 지우고, 기록 폴더가 비면 폴더도 치운다 */
function clearPending(recordFile: string): void {
  try { rmSync(recordFile, { force: true }); } catch (error) { throw new LedgerError(`검토 기록 자리를 치우지 못했다: ${recordFile} — 판정이 없으니 지운 뒤 다시 실행한다 (${(error as Error).message})`); }
  try { rmdirSync(dirname(recordFile)); } catch { /* 다른 기록이 있으면 남긴다 */ }
}

function fullReview(entry: ReviewEntry): boolean {
  const type = entry.followup?.type;
  return type === undefined || type === "owner" || type === "joint";
}

export function evidenceRereviewBase(ledgerTarget: string, name: string, criteria: readonly string[], entries: readonly LedgerEntry[]): ReviewEntry | undefined {
  const voided = voidedRecords(entries);
  const row = entries.findLast((entry): entry is ReviewEntry => entry.type === "review" && entry.target === name &&
    entry.verdict === "unknown" && !entry.stale && fullReview(entry) && !voided.has(`${entry.target}\0${entry.record}`) &&
    entry.required_criteria !== undefined && entry.structured_stage !== undefined);
  if (!row?.structured_stage || !matchingCriteria(criteria, row.required_criteria)) return undefined;
  try {
    const record = JSON.parse(readReviewRecord(ledgerTarget, row.record));
    const text = record.result?.text;
    if (typeof text !== "string" || textHash(text) !== row.result_hash) return undefined;
    const assessment = assessStructuredReview(row.structured_stage, text, row.required_criteria,
      row.permission_basis ? record.review?.snapshot?.split("\n").length : undefined);
    if (assessment.findings === null || assessment.evidence?.issues.some((issue) =>
      issue === "safety_unverified" || issue === "unknown_criterion" || issue === "permission_unverified")) return undefined;
    return row;
  } catch {
    return undefined;
  }
}

/** 기준점 검토의 기록이 원장과 맞는지 확인하고 재검토 입력을 만든다 */
type RereviewWithEvidence = Rereview & { previousSnapshot: string; previousAssessment?: StructuredAssessment };
export function loadRereview(ledgerTarget: string, base: ReviewEntry, current: string, kind: VerifyKind, scope?: ReviewScope): RereviewWithEvidence | undefined {
  const file = join(dirname(ledgerTarget), base.record);
  if (!existsSync(file)) throw new AgentError("invalid_request", `재검토 기준점의 기록 파일이 없다: ${file}`);
  let record: { result?: { text?: unknown }; review?: { hash?: unknown; snapshot?: unknown; structured_stage?: unknown;
    required_criteria?: unknown; permission_basis?: unknown; permission?: unknown } };
  try { record = JSON.parse(readReviewRecord(ledgerTarget, base.record)); } catch { throw new AgentError("invalid_request", `재검토 기준점의 기록 파일을 읽을 수 없다: ${file}`); }
  const snapshot = record.review?.snapshot;
  const text = record.result?.text;
  if (typeof snapshot !== "string" || typeof text !== "string" || reviewHash(snapshot) !== base.hash || textHash(text) !== base.result_hash) {
    throw new AgentError("invalid_request", `재검토 기준점의 기록이 원장과 맞지 않는다: ${file}`);
  }
  // 구조 누락 단건 판정은 나머지 평가를 억제했다. 구조를 채운 다음에는 목적·안전까지 처음 평가한다.
  if ((kind === "task" || base.kind === "task") && proofScopeIssues(snapshot).length) return undefined;
  if (record.review?.hash !== base.hash) throw new AgentError("invalid_request", `재검토 기준점의 기록이 원장과 맞지 않는다: ${file}`);
  let previousText = text;
  let previousAssessment: StructuredAssessment | undefined;
  const stamp = readLedger(ledgerTarget).findLast((row) => row.type === "format" && row.record === base.record);
  if (stamp || base.required_criteria !== undefined || record.review?.required_criteria !== undefined) {
    if (stamp?.type !== "format" || stamp.target !== base.target || stamp.hash !== base.hash ||
        !matchingCriteria(stamp.required_criteria, base.required_criteria) ||
        !matchingCriteria(stamp.required_criteria, record.review?.required_criteria) ||
        !matchesPermissionBasis(stamp.permission_basis, base.permission_basis) ||
        !matchesPermissionBasis(stamp.permission_basis, record.review?.permission_basis)) {
      throw new AgentError("invalid_request", "재검토 기준점의 필수 기준 기록이 원장과 맞지 않는다");
    }
  }
  if (stamp || base.structured_stage || record.review?.structured_stage !== undefined ||
      (scope && (Object.hasOwn(record, "assessment") || hasStructuredReviewFence(text)))) {
    if (!base.structured_stage || base.structured_stage !== record.review?.structured_stage ||
        (scope && base.structured_stage !== recordedStage(scope, ledgerTarget, base))) {
      throw new AgentError("invalid_request", "구조화된 검토 기준점의 단계가 원장과 맞지 않는다");
    }
    const assessment = assessStructuredReview(base.structured_stage, text, base.required_criteria,
      base.permission_basis ? snapshot.split("\n").length : undefined);
    previousAssessment = assessment;
    if (assessment.verdict !== base.verdict) throw new AgentError("invalid_request", "구조화된 검토 기준점의 판정이 원장과 맞지 않는다");
    const blocking = effectiveBlocking(assessment);
    if (base.permission_basis && base.verdict === "pass") {
      const permission = parseGrantedPermission(record.review?.permission);
      if (!assessment.permission || !permission || !base.permission ||
          !samePermission(permission, { ...assessment.permission, ...base.permission_basis }) || !samePermission(permission, base.permission)) {
        throw new AgentError("invalid_request", "재검토 기준점의 허가 범위가 원장과 맞지 않는다");
      }
    }
    previousText += `\n\n도구 판정에 반영된 기존 blocking\n${blocking.length ? blocking.join("\n") : "없음"}`;
    if (assessment.evidence) {
      previousText += `\n\n직전 기준별 증거 상태\n${JSON.stringify(assessment.evidence)}`;
    }
  }
  return { previousText, diff: lineDiff(snapshot, current), previousPassed: base.verdict === "pass", previousSnapshot: snapshot, previousAssessment };
}

/** 원장에 없는 기록(중단·기록 끊김의 흔적)을 원장에 자동 복구한다 — 사람이 원장을 손으로 고치지 않게.
 * 판정이 있으면 복구하고, pending은 판정 없는 중단으로 표시한다. */
function recoverOrphans(target: string, name: string, kindFor: (owner: string) => string, now: () => Date, scope?: ReviewScope): string[] {
  const notes: string[] = [];
  const ledger = readLedger(target);
  for (const rel of orphanRecords(target, ledger)) {
    const file = join(dirname(target), rel);
    let rec: { pending?: unknown; verifier?: unknown; cross?: unknown; cross_unavailable?: unknown; source?: unknown; result?: { text?: unknown; provider?: { value?: unknown }; duration_ms?: unknown; usage?: unknown }; review?: { target?: unknown; hash?: unknown; verdict?: unknown; kind?: unknown; call_id?: unknown; rereview_of?: unknown; snapshot?: unknown; followup?: unknown; confirmation_issue?: unknown; structured_stage?: unknown; after_diagnosis?: unknown; required_criteria?: unknown; permission_basis?: unknown; permission?: unknown; stale?: unknown } };
    try { rec = JSON.parse(readReviewRecord(target, rel)); } catch { throw new LedgerError(`원장에 없는 검토 기록을 읽을 수 없다: ${file} — 확인해 고치거나 지운 뒤 다시 실행한다`); }
    // 기록은 그 기록의 대상에 귀속한다 — 같은 폴더의 다른 대상(예: TASK.md와 구현 diff) 기록을 지금 대상의 fail로 가져가지 않는다
    const owner = typeof rec.review?.target === "string" && rec.review.target !== "" ? rec.review.target : name;
    const hash = typeof rec.review?.hash === "string" ? rec.review.hash : "";
    const text = rec.result?.text;
    const verdict = rec.review?.verdict;
    const structuredStage = rec.review?.structured_stage;
    // 두 형식 중 하나로만 검증한다. 단계가 빠진 새 기록을 옛 footer 판정으로 복구하지 않는다.
    const stamp = ledger.findLast((row) => row.type === "format" && row.record === rel);
    const evidenceFormat = stamp?.type === "format" ? stamp : undefined;
    const criteria = rec.review?.required_criteria;
    const matchingFormat = evidenceFormat
      ? evidenceFormat.target === owner && evidenceFormat.hash === hash && matchingCriteria(evidenceFormat.required_criteria, criteria)
      : criteria === undefined;
    const structured = !!evidenceFormat || structuredStage !== undefined ||
      (scope && (Object.hasOwn(rec, "assessment") || (typeof text === "string" && hasStructuredReviewFence(text))));
    const assessment = matchingFormat && matchesPermissionBasis(evidenceFormat?.permission_basis, rec.review?.permission_basis) &&
      isStructuredStage(structuredStage) && scope &&
      recordedStage(scope, target, { target: owner }) === structuredStage && typeof text === "string"
      ? assessStructuredReview(structuredStage, text, evidenceFormat?.required_criteria,
        evidenceFormat?.permission_basis && typeof rec.review?.snapshot === "string" ? rec.review.snapshot.split("\n").length : undefined) : null;
    const external = rec.source === "external" || rec.review?.stale === true ||
      ledger.some((row) => row.type === "call" && row.call_id === rec.review?.call_id && row.frozen_digest);
    const permission = assessment?.verdict === "pass" && assessment.permission && evidenceFormat?.permission_basis
      ? { ...assessment.permission, ...evidenceFormat.permission_basis } : undefined;
    const storedPermission = parseGrantedPermission(rec.review?.permission);
    const computed = (permission ? !!storedPermission && samePermission(permission, storedPermission) : rec.review?.permission === undefined)
      ? assessment?.verdict : null;
    const entryKind = typeof rec.review?.kind === "string" ? rec.review.kind : kindFor(owner);
    const recordedCall = {
      ...(typeof rec.review?.call_id === "string" ? { call_id: rec.review.call_id } : {}),
      ...(validFollowup(rec.review?.followup) ? { followup: rec.review.followup } : {}),
      ...(validDiagnosisLink(rec.review?.after_diagnosis) ? { after_diagnosis: rec.review.after_diagnosis } : {}),
    };
    let entry: ReviewEntry;
    // 기록 안의 판정을 그대로 믿지 않는다 — 원문의 판정·스냅숏 해시와 맞을 때만 그 판정으로, 아니면 fail(중단)으로 복구한다(위조·손상 기록으로 차단을 풀지 못하게)
    const consistent = !external && rec.pending !== true && typeof text === "string" && typeof rec.review?.snapshot === "string" && (verdict === "pass" || verdict === "fail" || verdict === "unknown")
      && (!structured
        ? (parseVerdict(text) === verdict || (verdict === "unknown" && recordedCall.followup?.type === "confirmation" &&
          (rec.review.confirmation_issue === "target_changed" || rec.review.confirmation_issue === "blocking_with_pass")))
        : computed === verdict)
      && hash !== "" && reviewHash(rec.review.snapshot) === hash;
    if (consistent && typeof text === "string" && (verdict === "pass" || verdict === "fail" || verdict === "unknown")) {
      const duration = rec.result?.duration_ms;
      const usage = rec.result?.usage;
      entry = { type: "review", at: now().toISOString(), kind: entryKind, target: owner, hash, verdict, verifier: typeof rec.verifier === "string" ? rec.verifier : "unknown", provider: typeof rec.result?.provider?.value === "string" ? rec.result.provider.value : null, rereview_of: typeof rec.review?.rereview_of === "string" ? rec.review.rereview_of : null, record: rel, result_hash: textHash(text), ...recordedCall,
        ...(typeof duration === "number" && Number.isFinite(duration) && duration >= 0 ? { duration_ms: duration } : {}),
        ...(reviewUsage(usage) ? { usage } : {}),
        ...(typeof rec.cross === "boolean" ? { cross: rec.cross } : {}),
        ...(validCrossUnavailable(rec.cross_unavailable) ? { cross_unavailable: rec.cross_unavailable } : {}),
        ...(isStructuredStage(structuredStage) ? { structured_stage: structuredStage } : {}),
        ...(evidenceFormat ? { required_criteria: evidenceFormat.required_criteria } : {}),
        ...(evidenceFormat?.permission_basis ? { permission_basis: evidenceFormat.permission_basis } : {}),
        ...(permission ? { permission } : {}),
      };
      notes.push(`${rel}(${owner}): 기록의 판정(${verdict})으로 원장에 복구했다`);
    } else {
      entry = { type: "review", at: now().toISOString(), kind: entryKind, target: owner, hash: hash || "unknown", verdict: "fail", verifier: "unknown", provider: null, rereview_of: null, record: rel, result_hash: textHash(""), interrupted: true, ...recordedCall };
      notes.push(`${rel}(${owner}): ${rec.pending === true ? "실행 중 중단돼 판정을 모른다" : "기록의 판정·원문·스냅숏이 서로 맞지 않는다"} — 중단으로 원장에 복구했다(유효 판정·재검토 기준점에서는 제외한다)`);
    }
    try { appendLedger(target, entry); } catch (error) { throw new LedgerError(`원장 복구에 실패했다: ${(error as Error).message}`); }
  }
  return notes;
}

function recoverScopeOrphans(scope: ReviewScope, now: () => Date): string[] {
  return scope.ledgerTargets.flatMap((ledger) => {
    const taskRoot = scope.unit === "task" && ledger === scope.lockTarget;
    return recoverOrphans(ledger, ledger === scope.ledgerTarget ? scope.name : "unknown",
      (owner) => taskRoot && owner.toLowerCase() === "task.md" ? "task" : "goal", now, scope);
  });
}

/** 옛 한정 확인을 빼고 전체 검토 계보의 최신 판정을 찾는다. */
function scopedReviewBase(scope: ReviewScope, entries: readonly LedgerEntry[]) {
  let base: { ledgerTarget: string; entry: ReviewEntry } | undefined;
  for (const ledgerTarget of scope.ledgerTargets) {
    const rows = ledgerTarget === scope.ledgerTarget ? entries : readLedger(ledgerTarget);
    const voided = voidedRecords(rows);
    for (const entry of rows) {
      if (entry.type !== "review" || entry.interrupted || entry.verdict === "unknown" ||
          !fullReview(entry) || voided.has(`${entry.target}\0${entry.record}`) ||
          recordedStage(scope, ledgerTarget, entry) !== scope.stage) continue;
      if (!base || base.entry.at <= entry.at) base = { ledgerTarget, entry };
    }
  }
  return base;
}

export async function verifyCommand(args: string[], deps: VerifyCliDeps): Promise<number> {
  const { values } = parseArgs({
    args,
    options: { "author-agent": { type: "string" }, "author-provider": { type: "string" }, purpose: { type: "string" }, "purpose-file": { type: "string" }, target: { type: "string" }, cwd: { type: "string" }, "timeout-ms": { type: "string" }, "allow-same-provider": { type: "boolean" }, model: { type: "string" }, out: { type: "string" }, kind: { type: "string" }, "call-agent": { type: "string" } },
    strict: true,
  });
  const now = deps.now ?? (() => new Date());
  let release: (() => void) | null = null;
  try {
    const author = req(values["author-agent"], VERIFY_USAGE);
    if (author !== "claude" && author !== "codex") throw new AgentError("invalid_request", "--author-agent는 claude|codex");
    const target = realTarget(req(values.target, VERIFY_USAGE));
    const callTarget = automaticCallTarget(values.cwd ?? process.cwd(), undefined, undefined, target);
    const member = resolveCallAgent(values["call-agent"], callTarget);
    const purpose = values["purpose-file"] ? readFileSync(values["purpose-file"], "utf8") : req(values.purpose, VERIFY_USAGE);
    const requestedKind = values.kind ?? "goal";
    if (requestedKind !== "goal" && requestedKind !== "task") throw new AgentError("invalid_request", "--kind는 goal|task");
    const scope = reviewScope(target);
    if (scope?.stage === "post" && requestedKind === "task") {
      throw new AgentError("invalid_request", "태스크의 사전 검토 대상은 루트 TASK.md다");
    }
    const kind = scope?.kind ?? requestedKind;
    const ledgerTarget = scope?.ledgerTarget ?? target;
    const ledgerTargets = scope?.ledgerTargets ?? [target];
    const out = values.out;
    if (out !== undefined) checkOut(out, target, ledgerTargets, scope);
    const name = scope?.name ?? targetName(target);

    release = acquireLock(scope?.lockTarget ?? target);
    const content = readFileSync(target);
    let artifact: string;
    try { artifact = scope?.stage === "pre" ? utf8(content) : content.toString("utf8"); }
    catch { throw new AgentError("invalid_request", "검토 대상이 NUL 없는 UTF-8 텍스트로 확인되지 않는다"); }
    const hash = reviewHash(artifact);
    // 구현 후 검토의 입력은 diff다. 형식 오류가 있으면 원장에 쓰지 않는다.
    if (scope?.stage === "post") {
      const issue = postTargetIssue(artifact);
      if (issue) throw new AgentError("invalid_request", issue);
    }
    if (scope?.stage === "pre") {
      const issues = [...reviewerLineIssues(artifact), ...proofScopeIssues(artifact)];
      if (issues.length) throw new AgentError("invalid_request", issues.join(" · "));
    }
    const criteria = scope ? reviewCriteria(scope, artifact) : undefined;
    const criterionIds = criteria?.map(({ id }) => id);
    const taskContract = scope?.stage === "post" ? postTaskContract(scope) : undefined;
    const recovered = scope ? recoverScopeOrphans(scope, now) : recoverOrphans(ledgerTarget, name, () => kind, now);
    const entries = readLedger(ledgerTarget);
    const history = reviewHistory(entries, name);
    const definitive = scope && scopedReviewBase(scope, entries);
    const evidenceBase = scope && !definitive && criterionIds && evidenceRereviewBase(ledgerTarget, name, criterionIds, entries);
    const base = scope
      ? definitive ?? (evidenceBase ? { ledgerTarget, entry: evidenceBase } : undefined)
      : history.base ? { ledgerTarget, entry: history.base } : undefined;
    const rereview = base && loadRereview(base.ledgerTarget, base.entry, artifact, kind, scope);
    const notices = base && base.ledgerTarget === ledgerTarget && base.entry.target === name &&
      base.entry.hash === hash && base.entry.verdict === "fail"
      ? [`직전 fail 검토(${base.entry.record}) 뒤 대상이 바뀌지 않았다.`] : [];
    const previousRecord = rereview && base
      ? relative(dirname(ledgerTarget), join(dirname(base.ledgerTarget), base.entry.record)).split(sep).join("/")
      : null;

    // 실행 전에 호출과 기록 자리를 만든다. 중단되면 다음 검토가 남은 기록을 복구한다.
    const call = scope ? { call_id: recordReviewCall(ledgerTarget, name, kind, now()) } : {};
    const recordName = nextRecordName(ledgerTarget);
    const recordFile = join(dirname(ledgerTarget), recordName);
    writeOrLedgerError(recordFile, JSON.stringify({ pending: true, review: { target: name, hash, kind, ...call } }, null, 2) + "\n", "검토 기록 자리");
    const timeout = values["timeout-ms"];
    let outcome: Awaited<ReturnType<typeof crossVerify>>;
    const observations: AgentCall[] = [];
    const cancellation = callTarget && callCancellation();
    try {
      outcome = await crossVerify({
        taskContract,
        kind, rereview, reviewStage: scope?.stage, criteria,
        authorAgent: author, authorProvider: values["author-provider"] as "anthropic" | "openai" | undefined,
        purpose, artifact, artifactName: target,
        cwd: values.cwd ?? process.cwd(), timeoutMs: timeout === undefined ? undefined : Number(timeout),
        allowSameProvider: values["allow-same-provider"], model: values.model, executors: deps.executors(), member,
        signal: cancellation?.signal,
        observeAttempt: callTarget && ((attempt, replacement) => {
          const observation = observedAgentCall(callTarget, attempt, "verify", values["call-agent"], replacement, member?.hash);
          observations.push(observation);
          tryRecordCall(callTarget, observation);
        }),
      });
    } catch (error) {
      clearPending(recordFile);
      throw error;
    } finally {
      cancellation?.release();
    }
    if (!outcome.ran) {
      clearPending(recordFile);
      const text = JSON.stringify({
        ...outcome,
        ...(notices.length ? { warning: notices.join(" ") } : {}),
        ...(recovered.length ? { recovered } : {}),
      }, null, 2) + "\n";
      if (out !== undefined) writeOrLedgerError(out, text, "--out 사본");
      deps.write(text);
      return 10;
    }

    const assessment = scope ? assessStructuredReview(scope.stage, outcome.result.text, criterionIds) : undefined;
    const verdict = assessment?.verdict ?? parseVerdict(outcome.result.text);
    const format = scope ? { structured_stage: scope.stage, required_criteria: criterionIds } : {};
    // 기록 파일에는 세션 ID를 남기지 않는다
    const result = { ...outcome.result, session_id: null };
    const review = { target: name, hash, kind, verdict, rereview_of: previousRecord, snapshot: artifact, ...call, ...format };
    const record = { ...outcome, ...(notices.length ? { warning: notices.join(" ") } : {}), result, review, ...(assessment ? { assessment } : {}) };
    if (criterionIds) {
      try { appendLedger(ledgerTarget, { type: "format", at: now().toISOString(), target: name, hash,
        record: recordName, required_criteria: criterionIds }); }
      catch (error) { throw new LedgerError(`검토 기록의 필수 기준을 원장에 쓰지 못했다: ${(error as Error).message}`); }
    }
    writeOrLedgerError(recordFile, JSON.stringify(record, null, 2) + "\n", "검토 기록");

    const entry: ReviewEntry = {
      type: "review", at: now().toISOString(), kind, target: name, hash, verdict, verifier: outcome.verifier,
      provider: outcome.result.provider.value ?? null, rereview_of: review.rereview_of, record: recordName, result_hash: textHash(outcome.result.text),
      duration_ms: result.duration_ms, usage: result.usage, cross: outcome.cross, ...call, ...format,
      ...(outcome.cross_unavailable ? { cross_unavailable: outcome.cross_unavailable } : {}),
    };
    try { appendLedger(ledgerTarget, entry); } catch (error) {
      throw new LedgerError(`검토는 실행됐지만 원장 기록에 실패했다(${(error as Error).message}) — 기록 파일 ${recordFile}을 확인하고 원장을 복구한 뒤 진행한다`);
    }
    const output: Record<string, unknown> = { ...outcome, last_decision_by: history.last_decision_by,
      review: { target: name, hash, verdict, rereview_of: review.rereview_of, record: recordName } };
    const lastCall = observations.at(-1);
    if (callTarget && lastCall) {
      const ref = relative(join(callTarget.root, callTarget.directory), recordFile).split(sep).join("/");
      if (tryRecordCall(callTarget, { ...lastCall, ref })) output.agent_call_id = lastCall.id;
    }
    if (assessment) {
      output.assessment = assessment;
      const gaps = evidenceGaps(assessment);
      if (gaps.length) output.evidence_action = { action: "collect_evidence", gaps };
    }
    if (recovered.length) output.recovered = recovered;
    if (verdict === "unknown") notices.push(assessment
      ? "구조화된 지적의 판정이 미확인이다. 원문과 형식을 확인한다."
      : "결과 마지막 줄에서 pass·fail 판정을 찾지 못했다(unknown)");
    else if (assessment?.differs) notices.push("원문 마지막 판정과 도구 판정이 다르다. 지적별 근거와 적용 등급을 확인한다.");
    if (notices.length) output.warning = notices.join(" ");
    if (scope && verdict === "fail" && assessment && rereview?.previousAssessment && previousRecord && base) {
      const root = resolve(scope.root, scope.unit === "task" ? "../../../.." : "../..");
      const unit = { kind: scope.unit, ref: `${basename(scope.root)}/${scope.stage}` };
      const signals = recurringReviewSignals(unit, root,
        { target: resolve(dirname(base.ledgerTarget), base.entry.target), snapshot: rereview.previousSnapshot,
          assessment: rereview.previousAssessment, record: previousRecord },
        { target, snapshot: artifact, assessment, record: recordName });
      if (signals.length) output.troubleshooterSignals = signals;
    } else if (!scope) {
      const signal = reviewFailureSignal([...entries, entry], entry);
      if (signal) output.troubleshooterSignals = [signal];
    }
    // 원장 확정 뒤에 보조 사본을 쓴다.
    if (out !== undefined) writeOrLedgerError(out, JSON.stringify(record, null, 2) + "\n", "--out 사본");
    deps.write(JSON.stringify(output, null, 2) + "\n");
    return 0;
  } catch (error) {
    if (error instanceof LedgerError) {
      deps.write(JSON.stringify({ is_error: true, error: { code: "invalid_request", message: error.message } }, null, 2) + "\n");
      return 2;
    }
    if (!(error instanceof AgentError)) throw error;
    deps.write(JSON.stringify(errorPayload(error), null, 2) + "\n");
    return error.exitCode;
  } finally {
    release?.();
  }
}
