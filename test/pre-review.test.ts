import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { proofScopeIssues, reviewerLineIssues, reviewIssues, reviewHash, taskFormat } from '../src/project/pre-review.ts';

test('v2 증명 범위의 구조와 기존 TASK 판정을 유지한다', () => {
  const marker = '- TASK 형식: v2\n';
  const scope = '## 증명 범위\n\n- 판정 주체: 자동 테스트\n- 구현 후 reviewer: 필요 — 시험 고정본\n- 포함: 호환 검사\n- 범위 밖: 운영 측정은 설치 뒤\n\n## 기준\nT-1\n';
  const valid = marker + scope;
  assert.deepEqual(reviewIssues('## 목적\n옛 TASK\n'), []);
  assert.deepEqual(reviewIssues(valid), []);
  assert.deepEqual(reviewIssues(valid.replaceAll('\n', '\r\n')), []);
  for (const [text, expected] of [
    [marker + '## 기준\nT-1\n', /절 누락/],
    [marker + '## 증명 범위\n<!-- 안내 -->\n## 기준\nT-1\n', /빈 절/],
    [marker + scope.replace('- 판정 주체: 자동 테스트\n', ''), /판정 주체/],
    [marker + scope.replace('자동 테스트', '<!-- 선택 -->'), /판정 주체/],
    [valid.replace('v2', 'v3'), /지원하지 않는/],
    [marker + valid, /중복/],
  ] as const) assert.match(reviewIssues(text).join(), expected);
  assert.equal(taskFormat(scope), 'legacy');
  assert.equal(taskFormat(valid), 'v2');
  assert.equal(taskFormat(valid.replace('v2', 'v 2')), 'invalid');
  assert.equal(taskFormat('<!--\n' + marker + '-->\n## 목적\n옛 형식'), 'legacy');
  assert.equal(taskFormat('```md\n' + marker + '```\n## 목적\n옛 형식'), 'legacy');
  assert.equal(taskFormat('## 예시\n' + marker), 'legacy');
  assert.match(reviewIssues(marker + '```md\n' + scope + '```\n').join(), /절 누락/);
  assert.deepEqual(reviewIssues(marker + '```html\n<!--\n```\n' + scope + '\n<!-- 안내 -->\n'), []);
  assert.deepEqual(reviewIssues(marker + '<!--\n```\n-->\n' + scope), []);
  assert.deepEqual(reviewIssues(marker + '## 재료\n인라인 예제 `<!--` 설명\n' + scope + '\n<!-- 안내 -->\n'), []);
});

test('P017 T01 S-2: 구현 후 reviewer 줄은 증명 범위 안 정확히 한 줄의 필요·생략 — 이유다', () => {
  const marker = '- TASK 형식: v2\n';
  const line = '- 구현 후 reviewer: 필요 — 허가 분기가 바뀐다\n';
  const scope = (body: string) => marker + '## 증명 범위\n- 판정 주체: 자동 테스트\n' + body + '- 포함: 게이트\n\n## 기준\nT-1\n';
  const issues = (text: string) => ({ line: reviewerLineIssues(text), gate: reviewIssues(text) });
  for (const [text, expected] of [
    [scope(''), /줄 누락/],
    [scope(line + line), /줄 중복/],
    [scope('- 구현 후 reviewer: 아마 — 모른다\n'), /필요 또는 생략/],
    [scope('- 구현 후 reviewer: 필수 — 이유\n'), /필요 또는 생략/],
    [scope('- 구현 후 reviewer: 필요\n'), /이유 누락/],
    [scope('- 구현 후 reviewer: 생략 —   \n'), /이유 누락/],
    [scope('- 구현 후 reviewer: <!-- 필요 — 이유 | 생략 — 이유 -->\n'), /주석이 섞였다/],
    [scope('<!--\n' + line + '-->\n'), /줄 누락/],
    [scope('```\n' + line + '```\n'), /줄 누락/],
    [scope(line) + '## 접근\n' + line, /절 밖/],
    // 경계: 정본 머리가 아닌 변형 줄 단독은 필드가 아니므로 누락이다(의미 판독은 사전 reviewer 몫, D3).
    [scope('* 구현 후 reviewer: 필요 — 이유\n'), /줄 누락/],
    // 원문 줄 동일성(상위 검토 슬롯 2): 주석 제거로만 생긴 머리는 세지 않고, 줄 안 주석은 형식 문제다.
    [scope('<!-- 예시 -->- 구현 후 reviewer: 생략 — 문구만\n'), /줄 누락/],
    [scope('- 구현 후 revi<!-- 예시 -->ewer: 생략 — 문구만\n'), /줄 누락/],
    [scope('- 구현 후 reviewer: 생<!-- 설명 -->략 — 이유\n'), /주석이 섞였다/],
    [scope('- 구현 후 reviewer: 필요 — <!-- 이유 -->\n'), /주석이 섞였다/],
  ] as const) {
    const found = issues(text);
    assert.match(found.line.join(), expected, text);
    assert.deepEqual(found.gate, found.line, text);
  }
  for (const text of [scope(line), scope('- 구현 후 reviewer: 생략 — 문구만 바뀐다\n'), scope('- 구현 후 reviewer:필요-이유\n'),
    scope(line).replaceAll('\n', '\r\n'),
    // 경계: 정본 줄과 변형 줄이 함께 있으면 변형은 필드로 보지 않는다(상충은 사전 reviewer가 본다).
    scope(line + '1. 구현 후 reviewer: 생략 — 문구만\n'),
    // 정본 줄과 주석 제거로만 머리가 생기는 줄: 허위 중복이 아니다(R4 b).
    scope(line + '<!-- 예시 -->- 구현 후 reviewer: 생략 — 문구만\n')]) {
    assert.deepEqual(issues(text), { line: [], gate: [] }, text);
  }
  // legacy TASK는 줄이 없어도 문제 없다.
  assert.deepEqual(issues('## 목적\n옛 TASK\n## 증명 범위\n- 판정 주체: 자동 테스트\n'), { line: [], gate: [] });
  // 증명 범위 구조가 깨지면 기존 구조 문제만 낸다.
  for (const text of [marker + '## 목적\n없음\n', marker + '## 증명 범위\n' + line, marker + '## 증명 범위\n<!-- 빈 절 -->\n## 기준\n']) {
    assert.deepEqual(reviewerLineIssues(text), []);
    assert.deepEqual(reviewIssues(text), proofScopeIssues(text));
    assert.ok(proofScopeIssues(text).length);
  }
});

test('TASK 해시는 CRLF만 정규화하고 상태 변경을 무시한다', () => {
  const task = '# 태스크\n- 상태: 진행\n\n## 목적\n기준\n';
  const crlf = task.replaceAll('\n', '\r\n');
  const mixed = task.replace('\n', '\r\n').replace('## 목적\n', '## 목적\r\n');
  const legacyLf = createHash('sha256').update(task.replace(/^- 상태: .+$/m, '- 상태:')).digest('hex');
  assert.equal(reviewHash(task), legacyLf);
  assert.equal(reviewHash(crlf), legacyLf);
  assert.equal(reviewHash(mixed), legacyLf);
  assert.equal(reviewHash(crlf.replace('진행', '완료')), legacyLf);
  for (const changed of [task + '변경', task.replace('기준\n', '기준\r'), '\uFEFF' + task]) assert.notEqual(reviewHash(changed), legacyLf);
});
