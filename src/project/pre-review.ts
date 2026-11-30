import { createHash } from 'node:crypto';

/** 명시적 표지만으로 호환 경계를 정한다. 절 누락을 옛 형식으로 오인하지 않는다. */
export function taskFormat(task: string): 'legacy' | 'v2' | 'invalid' {
  const header = visibleMarkdown(task).split(/^## /m)[0]!;
  const markers = [...header.matchAll(/^- TASK 형식:([^\n]*)$/gm)];
  if (!markers.length) return 'legacy';
  return markers.length === 1 && markers[0]![1]!.trim() === 'v2' ? 'v2' : 'invalid';
}

/** 주석과 fenced 예제는 실제 문서 필드가 아니다. 완전한 Markdown 의미 판독은 reviewer 책임이다. */
function visibleMarkdown(task: string): string {
  let fence: string | undefined;
  let comment = false;
  return task.replace(/\r\n/g, '\n').split('\n').map(line => {
    if (fence) {
      const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && line.trim() === mark) fence = undefined;
      return '';
    }
    if (comment) {
      const end = line.indexOf('-->');
      if (end < 0) return '';
      line = line.slice(end + 3);
      comment = false;
    }
    line = line.replace(/(`+)(.*?)\1/g, span => span.replaceAll('<!--', '&lt;!--'));
    while (line.includes('<!--')) {
      const start = line.indexOf('<!--'), end = line.indexOf('-->', start + 4);
      if (end < 0) { line = line.slice(0, start); comment = true; break; }
      line = line.slice(0, start) + line.slice(end + 3);
    }
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark) { fence = mark; return ''; }
    return line;
  }).join('\n');
}

/** Warn about the reviewed plan without changing its gate result. */
export function taskPlanWarnings(task: string, taskId: string): string[] {
  const limit = 80;
  const lineCount = task.replace(/\r\n/g, '\n').trimEnd().split('\n').length;
  const warnings: string[] = [];
  if (lineCount > limit) warnings.push(`TASK가 ${lineCount}줄이다 (권장 ${limit}줄 이하)`);
  const own = taskId.toUpperCase();
  const ownBrief = own.replace(/^T/, 'BR');
  const other = new Set<string>();
  const sections = visibleMarkdown(task).matchAll(/^## (?:기준|테스트)[ \t]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm);
  for (const [, body] of sections) {
    for (const [id] of body!.matchAll(/(?<![A-Za-z0-9_-])(?:T|BR)\d{2}(?![A-Za-z0-9_-])/g)) {
      if (id !== own && id !== ownBrief) other.add(id);
    }
  }
  if (other.size) warnings.push(`기준·테스트에 다른 태스크 번호가 있다 (${[...other].join(', ')})`);
  return warnings;
}

export function proofScopeIssues(task: string): string[] {
  const format = taskFormat(task);
  if (format === 'legacy') return [];
  if (format === 'invalid') return ['TASK 형식: 중복 또는 지원하지 않는 버전'];
  const visible = visibleMarkdown(task);
  const sections = [...visible.matchAll(/^## 증명 범위[ \t]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm)];
  if (sections.length !== 1) return ['증명 범위: 절 누락 또는 중복'];
  const body = sections[0]![1]!.trim();
  if (!body) return ['증명 범위: 빈 절'];
  if (!/^- 판정 주체:[ \t]*\S[^\n]*$/m.test(body)) return ['증명 범위: 판정 주체 누락 또는 빈 값'];
  return [];
}

/**
 * v2 `## 증명 범위`의 `- 구현 후 reviewer: 필요|생략 — 이유` 줄 형식만 본다.
 * 증명 범위 구조가 이미 깨졌으면 그 문제가 먼저이므로 빈 배열을 낸다.
 */
export function reviewerLineIssues(task: string): string[] {
  if (taskFormat(task) !== 'v2' || proofScopeIssues(task).length) return [];
  // 형식만 기계가 본다(D3): 정본 줄 머리 `- 구현 후 reviewer:`의 정확 일치를 원문 줄에 적용한다.
  // visibleMarkdown은 줄 수를 보존하므로 원문 줄과 인덱스로 맞춘다. 주석 제거로만 머리가 생긴 줄은 세지 않고,
  // 원문과 주석 제거 결과가 다르면(줄 안 주석) 형식 문제다. 표지·들여쓰기 변형 같은 의미 상충은 사전 reviewer가 판정한다.
  const head = '- 구현 후 reviewer:';
  const raw = task.replace(/\r\n/g, '\n').split('\n');
  const visible = visibleMarkdown(task).split('\n');
  let inScope = false, outside = 0, mixed = false;
  const inside: string[] = [];
  visible.forEach((shown, i) => {
    if (shown.startsWith('## ')) { inScope = /^## 증명 범위[ \t]*$/.test(shown); return; }
    if (!shown.startsWith(head) || !raw[i]!.startsWith(head)) return;
    if (raw[i] !== shown) mixed = true;
    if (inScope) inside.push(shown.slice(head.length)); else outside++;
  });
  if (mixed) return ['구현 후 reviewer: 줄에 주석이 섞였다 — 주석 없이 원문 한 줄로 쓴다'];
  const issues: string[] = [];
  if (outside) issues.push('구현 후 reviewer: 증명 범위 절 밖에 줄이 있다');
  if (!inside.length) return [...issues, '구현 후 reviewer: 줄 누락 — `- 구현 후 reviewer: 필요|생략 — 이유`'];
  if (inside.length > 1) return [...issues, '구현 후 reviewer: 줄 중복'];
  const value = inside[0]!;
  const choice = value.trim().split(/[ \t—-]/)[0];
  if (choice !== '필요' && choice !== '생략') return [...issues, '구현 후 reviewer: 값은 필요 또는 생략'];
  if (!/^[ \t]*(?:필요|생략)[ \t]*[—-][ \t]*\S/.test(value)) return [...issues, '구현 후 reviewer: 이유 누락 — `필요|생략 — 이유`'];
  return issues;
}

/** CRLF만 LF로 정규화하고 상태 값을 제외한다. 나머지 문자는 그대로다. */
export function reviewHash(task: string): string {
  return createHash('sha256').update(task.replace(/\r\n/g, '\n').replace(/^- 상태: .+$/m, '- 상태:')).digest('hex');
}

export const UNSAFE_TASK_MODE = '검토 대상이 일반 파일이 아니거나 파일 모드가 달라졌다';
export const UNSAFE_PATH = '경로가 안전하지 않다';

/** TASK 형식 v2의 절과 reviewer 행만 알린다. */
export function reviewIssues(task: string): string[] {
  const scope = proofScopeIssues(task);
  return scope.length ? scope : reviewerLineIssues(task);
}
