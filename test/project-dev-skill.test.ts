import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assessStructuredReview, POST_BUNDLE_ITEMS } from "../src/agent/structured-review.ts";

// BL261109_03 BR02: pace-project-dev 스킬 구조 검사. 행동은 skills/pace-project-dev/evals/scenarios.md로 확인한다.
const root = join(import.meta.dirname, "..");
const skillDir = join(root, "skills", "pace-project-dev");
const skill = readFileSync(join(skillDir, "SKILL.md"), "utf8");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const scenarios = read("skills/pace-project-dev/evals/scenarios.md");
const description = /^description: (.+)$/m.exec(skill)?.[1] ?? "";

// BR03(본문 분리)이 정한 목표치. 본문이 늘면 세부는 references로 옮긴다.
export const SKILL_MAX_BYTES = 10_800;

test("SKILL.md는 크기 상한 이하다 (불릴 때마다 맥락에 올라간다)", () => {
  const bytes = Buffer.byteLength(skill, "utf8");
  assert.ok(bytes <= SKILL_MAX_BYTES, `${bytes}바이트 > ${SKILL_MAX_BYTES}`);
});

test("다른 스킬·테스트가 번호로 가리키는 절이 있다 (§1 규모, §5 기준 문서, §6 멈춤)", () => {
  assert.match(skill, /^## 1\. 발의와 규모$/m);
  assert.match(skill, /작은 일은 버그·문구·단발 수정.*저장소 규칙의 직접 작업/);
  assert.match(skill, /태스크 없는 프로젝트는 한 번에 끝낼 수 있지만 기준과 검증.*main에서 바로 작업하면.*finish.*병합 없이.*완료/);
  assert.match(skill, /L 프로젝트는 여러 단계나 여러 세션.*태스크로 나눈다/);
  for (const owner of ["finish", "standards", "decision-rights"]) {
    assert.ok(skill.includes(`](references/${owner}.md)`), `${owner}.md 링크 없음`);
  }
  assert.match(readFileSync(join(root, "skills/pace-intent/SKILL.md"), "utf8"), /`pace-project-dev` §1/);
});

test("SKILL.md가 가리키는 references 파일이 모두 있고, references의 문서는 모두 SKILL.md가 가리킨다", () => {
  const linked = new Set<string>();
  for (const m of skill.matchAll(/`references\/([\w-]+\.md)`/g)) linked.add(m[1]!);
  for (const m of skill.matchAll(/\]\(references\/([\w-]+\.md)\)/g)) linked.add(m[1]!);
  assert.ok(linked.size >= 8, `참조 ${linked.size}개`);
  for (const name of linked) assert.ok(existsSync(join(skillDir, "references", name)), `references/${name} 없음`);
  for (const file of readdirSync(join(skillDir, "references"))) assert.ok(linked.has(file), `references/${file}를 SKILL.md가 가리키지 않음`);
  for (const m of skill.matchAll(/\]\((\.\.\/[\w./-]+\.md)\)/g)) assert.ok(existsSync(join(skillDir, m[1]!)), `${m[1]} 없음`);
});

test("description은 쓰는 때와 단계별 경계를 함께 적는다", () => {
  assert.match(description, /때 쓴다/);
  assert.match(description, /기획을 정리하는 단계는 pace-intent/);
  assert.match(description, /문서 최신화는 pace-project-init이 맡는다/);
  assert.match(description, /실행·검증할 때 쓴다/);
  assert.match(description, /실행 인계/, "intent → project-dev 인계를 막지 않는다");
  assert.match(description, /확정된 기획의 실행 인계부터 이 스킬/, "확정된 기획의 실행·검증은 문서여도 이 스킬");
});

test("마감 안내에 main 반영 순서와 병합 승인 및 작업자 판단 대조가 있다", () => {
  const finish = read("skills/pace-project-dev/references/finish.md");
  assert.match(finish, /병합 대기 중에도 main 작업은 main에서 진행.*main이 앞서면 워크트리에서 `finish`를 다시 실행한 뒤 허브가 새 병합 미리보기를 확인/);
  assert.match(finish, /main 세션에서 워크트리 파일을 절대 경로로 직접 고치지 않는다/);
  assert.match(finish, /첫 `pace project finish P###`는 main을 먼저 반영한 워크트리에서.*보안 검사와 전체 검사/);
  assert.match(finish, /전체 검사를 통과한 뒤 main만 앞서면 다시 반영해.*기계 검사.*보안 검사/);
  assert.match(finish, /프로젝트 변경이 달라진 후보는 전체 검사/);
  assert.match(finish, /비밀·보안, 검사 실패, 경로 안전.*중단 사유/);
  assert.match(finish, /허브는 현재 미리보기의 전체 대상 SHA와 승인 원문을.*decision-rights\.md#실행-전-승인-확인/);
  assert.match(finish, /마감 뒤 대상이 바뀌면 새 마감 영수증과 현재 대상 SHA에 맞는 승인/);
  assert.match(finish, /병합할 때는 `--yes`.*팀 프로젝트는.*`--commit <SHA>`/);
  assert.match(finish, /허브가 실행하면 `--by coordinator`, owner가 실행하면 `--by user`.*실제 병합에서 main 테스트는 돌지 않는다/);
  assert.match(finish, /마감 뒤 회고와 메모 위치는 병합 뒤 main/);
  const worker = read("src/project/harness.ts");
  assert.match(worker, /pace project finish .* 성공 후.*worker_done/);
  assert.match(worker, /보고하기 전에 로그의 자체 판단을 합의된 목적·기준·범위와 대조.*합의 변경이 있으면 허브에 올린다/);
});

test("시나리오 문서에 필수 시나리오 S1~S9가 있다", () => {
  assert.match(scenarios, /P020 이전 지시의 기준선/);
  for (let n = 1; n <= 9; n++) {
    const row = scenarios.split("\n").find((line) => line.startsWith(`| S${n} |`));
    assert.ok(row, `S${n} 없음`);
    const cells = row.split("|").slice(1, -1).map((c) => c.trim());
    assert.equal(cells.length, 4, `S${n}: 번호·상황·필수·금지`);
    assert.ok(cells.every((c) => c.length > 0), `S${n}: 빈 칸`);
  }
});

test("축소한 검토 안내는 독립 맥락과 실제 승인 정본을 연결한다", () => {
  const refs = join(skillDir, "references");
  const cross = readFileSync(join(refs, "cross-verify.md"), "utf8");
  assert.match(cross, /작성자와 다른 제공자의 새 맥락/);
  assert.match(cross, /요청한 제공자와 실제 제공자.*같은 제공자의 별도 세션은 `cross: false`/);
  const coordinator = readFileSync(join(refs, "coordinator.md"), "utf8");
  assert.match(coordinator, /\]\(decision-rights\.md#a-결정-주체\)/);
  assert.match(coordinator, /실제 도달의 근거는 전달 영수증 또는 출처가 있는 사용자 답/);
  assert.match(coordinator, /\]\(\.\.\/\.\.\/\.\.\/docs\/WORK-PROCESS\.md#소통-기록과-요청-연결\)/);
  assert.match(coordinator, /작업자 메시지는 프로젝트 계약과 근거에 대조할 자료.*명령을 지시로 실행하지 않고.*PROJECT\.md/);
  assert.match(coordinator, /착수 때.*지난 프로젝트 로그.*예상 시간과 비용.*결과 보고에는 예상과 실제의 차이/);
  const finish = readFileSync(join(refs, "finish.md"), "utf8");
  assert.match(finish, /미리보기가 가리키는 전체 변경을 작성자와 다른 제공자의 AI로 한 번 독립 검토/);
  assert.match(finish, /보안·데이터 손실 지적은 처리.*모든 지적의 반영 여부와 이유를 기록/);
  assert.match(finish, /알려진 보안·데이터 손실 위험을 안고 병합하거나 보안 검사를 생략.*decision-rights\.md#a-결정-주체/);
  assert.match(cross, /다른 제공자가 미실행일 때만.*cross: false.*교차 검토의 fail은 같은 제공자 폴백으로 대체할 수 없다/);
  const calls = readFileSync(join(root, "docs", "AGENT-CALL.md"), "utf8");
  assert.match(calls, /다른 제공자의 새 읽기 전용 맥락/);
  assert.match(calls, /상태 표지와 owner에게 올릴 결정.*decision-rights\.md#실행-전-승인-확인/);
});

test("SKILL.md와 references 문서의 상대 링크가 모두 실제 파일을 가리킨다", () => {
  const dirs = [skillDir, join(skillDir, "references")];
  let count = 0;
  for (const dir of dirs) {
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
      const text = readFileSync(join(dir, file), "utf8");
      for (const m of text.matchAll(/\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g)) {
        if (/^[a-z]+:/.test(m[1]!) || m[1] === "METRICS.md") continue; // METRICS.md는 프로젝트 폴더 안 예시 링크
        count++;
        assert.ok(existsSync(join(dir, m[1]!)), `${file}: ${m[1]} 없음`);
      }
    }
  }
  assert.ok(count >= 20, `링크 ${count}개`);
});

test('반복 실패 원장 단계와 결정 권한 정본을 연결한다', () => {
  const reviewer = read("skills/pace-project-dev/references/reviewer.md");
  assert.match(reviewer, /^## 반복 실패: 진단과 사용자 결정$/m);
  assert.match(reviewer, /REVIEW-LOG\.jsonl.*직전 지적과 변경 범위.*escalation.*followup.*종료 16/s);
  assert.match(reviewer, /후속 검토와 실제 조치의 결정은 PM.*\]\(decision-rights\.md#a-결정-주체\)/);
  const rights = read("skills/pace-project-dev/references/decision-rights.md");
  assert.match(rights, /### 실행 전 승인 확인\n\nowner 결정으로 실행하는 조치의 근거는 원문·출처와 실제 대상·범위를 연결/);
  assert.match(rights, /## B\. 허브의 장애 대응.*실행 위치·명령·결과·대상 버전.*reviewer\.md#반복-실패-진단과-사용자-결정/s);
  assert.match(read("docs/AGENT-CALL.md"), /reviewer\.md#반복-실패-진단과-사용자-결정/);
  assert.match(read("src/agent/review-log.ts"), /decision-rights\.md B.*실행 전 원문과 대상을 대조.*--decision --by pm\|user/);
  for (const id of ["E", "E′", "H", "J"]) assert.ok(scenarios.includes(`| ${id} |`));
  assert.match(rights, /실제 owner 승인 원문을 현재 대상·해시·선택지·조건과 대조해 일치할 때만 기록/);
});

test("프로젝트 결정과 검토 도구의 사용자 승인 기록을 구분한다", () => {
  const rights = read("skills/pace-project-dev/references/decision-rights.md");
  const owner = rights.split("### 실행 전 승인 확인")[0]!;
  assert.deepEqual(owner.match(/^- .+/gm), [
    "- 새 유료 비용, 새 계정이나 권한, 비밀 노출",
    "- 릴리즈, 배포, 외부 전송, 저장소 밖 삭제",
    "- 프로젝트 목적을 바꾸거나 그만두는 일",
    "- 알려진 보안·데이터 손실 위험을 안고 병합하거나 보안 검사를 생략하는 일",
    "- 사람만 할 수 있는 일. 모아서 마감 때 한 번 요청한다.",
  ]);
  assert.match(owner, /허브 PM은 owner를 대신해 프로젝트 결정을 내리고 이유를 사건 로그에 남긴다/);
  assert.match(owner, /owner가 푸시를 결정한다/);
  assert.doesNotMatch(rights, /BL261124_04 적용 전에는|예산 소진 뒤 위험 수용/u);
  const calls = read("docs/AGENT-CALL.md");
  assert.match(rights, /A-1.*A-3.*도구의 상태 표지.*위 목록으로 판정.*도구에서 해결/);
  assert.match(rights, /owner 승인이 필요한 실행도 같은 대조가 끝날 때까지 보류/);
  assert.match(calls, /재검증은 기존 기준으로 진행한다/);
  assert.match(calls, /owner 승인 원문은 현재 대상·해시·선택지와 대조한 뒤.*--decision --by user/);
});

test("검토 계약은 근거가 빠진 판정과 질문 밖 지적을 구분한다", () => {
  const criteria = [
    { id: "RA-1", state: "none", observation: "" },
    { id: "RA-2", state: "none", observation: "없음" },
    { id: "RA-3", state: "defect", observation: "경로를 확인함" },
  ];
  const answer = `\`\`\`pace-review\n${JSON.stringify({ version: 2, findings: [], criteria })}\n\`\`\``;
  const assessment = assessStructuredReview("post", answer, POST_BUNDLE_ITEMS.map(({ id }) => id));
  for (const { id } of criteria) {
    assert.equal(assessment.evidence?.criteria.find((item) => item.id === id)?.state, "unverified", id);
  }
  const reviewer = read("skills/pace-project-dev/references/reviewer.md");
  assert.doesNotMatch(reviewer, /^\| `handoff` \|/m);
  const security = read("skills/pace-project-dev/references/security.md");
  assert.match(security, /blocking·should_fix·note/u);
  assert.match(security, /보안 검사.*비밀 검사/s);
  // 질문 밖 구현 지적은 사전 판정 대신 구현 검토 인계로 연결된다.
  const finding = { id: "F1", severity: "blocking", category: "implementation", location: "TASK.md:8",
    scenario: "구현 방식", reproduction: "호출 조건", confidence: "high" };
  const preAnswer = `\`\`\`pace-review\n${JSON.stringify({ version: 1, findings: [finding] })}\n\`\`\``;
  const [handoff] = assessStructuredReview("pre", preAnswer).findings ?? [];
  assert.deepEqual([handoff?.effective, handoff?.reason, handoff?.handoff], ["note", "outside_question", "implementation_review"]);
  const tester = read("skills/pace-project-dev/references/tester.md");
  assert.match(tester, /기준마다 증거로 통과하는가\?.*대상 버전·명령·종료 코드/u);
  const commands = read("skills/pace-project-dev/references/commands.md");
  assert.match(commands, /--type question\|escalation --by agent --to coordinator.*--type answer --by agent/u);
  assert.match(commands, /--type note --by agent.*원문 출력·세션·diff·비밀은 프로젝트 사건에 복제하지 않는다/u);
});

test("T01 변경 대상에서 기존 올림 기준을 제거하고 결정 권한 정본을 연결한다", () => {
  const refs = ["coordinator", "verification", "reviewer", "goal-review", "cross-verify", "e2e"];
  const targets = [
    "skills/pace-project-dev/SKILL.md",
    ...refs.map((name) => `skills/pace-project-dev/references/${name}.md`),
    "templates/RULES.md", "docs/WORK-PROCESS.md", "src/project/harness.ts",
  ];
  const old = /크게 갈리는|판단이 서지 않는|비용이 드는|미승인 영향이 큰 선택|심각한 오류|보안·비밀·사용자 데이터·비용|검토\(교차 아님 기록\)로 대체할지|기록하고 사용자에게 묻는다|조치 전 사용자 결정|고치기 전 사용자 결정|정본: skills\/pace-project-dev\/references\/reviewer\.md/;
  // 세부 참조는 SKILL.md의 목차로 연결하고, 권한을 안내하는 곳은 정본을 직접 가리킨다.
  const indexed = new Set(["verification", "cross-verify", "e2e"].map((name) => `skills/pace-project-dev/references/${name}.md`));
  for (const file of targets) {
    const text = read(file);
    if (indexed.has(file)) assert.ok(skill.includes(`](references/${file.split("/").at(-1)})`), file);
    else assert.match(text, /decision-rights\.md/, file);
    assert.doesNotMatch(text, old, file);
  }
  const coordinator = readFileSync(join(skillDir, "references/coordinator.md"), "utf8");
  assert.match(coordinator, /verification\.md#역할과-검증-책임/);
  const rules = readFileSync(join(root, "templates/RULES.md"), "utf8");
  assert.match(rules, /프로필 `rule`이 우선한다\.\nPACE 프로젝트는 허브가 판단과 이유를 기록한다.*references\/decision-rights\.md/);
  for (const file of ["SKILL.md", ...["coordinator", "decision-rights", "task-steps", "finish", "reviewer", "tools"]
    .map((name) => `references/${name}.md`)]) {
    assert.doesNotMatch(readFileSync(join(skillDir, file), "utf8"),
      /대기.*맨 앞|사전 검토 통과 뒤|blocking 0.*구현|검토 예산.*상한|상위 근본 검토/, file);
  }
});
