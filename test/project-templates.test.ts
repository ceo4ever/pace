import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fillTemplate } from "../src/core/fsutil.ts";
import { templatesDir } from "../src/core/paths.ts";

const REQUIRED: Record<string, string[]> = {
  "PROJECT.md": ["- 상태: 정의", "- 출처:", "- 브랜치:", "## 목적", "## 기준", "| P-1 |", "## 넘지 않을 선", "## 태스크", "| T | 이름 | 상태 | 커밋 |", "## 결정·진행 메모"],
  "TASK.md": ["- 상태: 진행", "## 목적", "## 기준", "| T-1 |", "## 넘지 않을 선"],
  "TASK-CLOSE.md": ["## 기준 대조", "| T-1 |", "## 남긴 것"],
  "PROJECT-CLOSE.md": ["## 기준 대조", "| P-1 |", "## 보안", "## 남은 일", "## 회고"],
  "E2E-SCENARIO.md": ["```yaml", "steps:", "expect:", "value_ref", "fragment"],
};

const VALUES = {
  projectId: "P003",
  projectName: "예약 발송",
  date: "2026-10-24",
  datetime: "2026-10-24 09:30",
  source: "대화 2026-10-24",
  branch: "project/P003",
  worktree: "../app.wt/P003/",
  taskId: "T01",
  taskName: "예약 저장",
  scenarioId: "S-1",
};

const read = (name: string) => readFileSync(join(templatesDir, "project", name), "utf8");

test("프로젝트 템플릿 5종이 필수 절을 모두 가진다", () => {
  for (const [name, parts] of Object.entries(REQUIRED)) {
    const text = read(name);
    for (const part of parts) assert.ok(text.includes(part), `${name}: ${part}`);
  }
});

test("표준 값으로 채우면 자리표시가 남지 않는다", () => {
  for (const name of Object.keys(REQUIRED)) {
    const filled = fillTemplate(read(name), VALUES);
    assert.doesNotMatch(filled, /\{\{|\}\}/, name);
  }
});

test("새 TASK 양식에는 옛 사전 검토와 TASK 형식 표지가 없다", () => {
  assert.doesNotMatch(fillTemplate(read("TASK.md"), VALUES), /^- (?:사전 검토|TASK 형식):/m);
});
