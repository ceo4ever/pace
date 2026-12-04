const SECRET = [
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bxox[abpr]-[A-Za-z0-9-]{10,}/,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/,
];
/**
 * 키워드 = 값. 값이 환경 변수 이름(대문자·숫자·_)이거나 자리표시($·<·{)면 비밀로 보지 않는다.
 * 따옴표 문자열 리터럴 값은 항상 비밀 후보다. 따옴표 없는 값은 함수 호출·멤버 접근·타입 표기처럼
 * 원문이 아닌 코드 모양(함수 호출·멤버 접근·타입 표기)이면 코드 파일(isCodeFile)에서만 오탐으로 본다.
 */
const SECRET_KV = /\b(?:password|passwd|secret|token|api[_-]?key)["']?\s*([:=]\s*)(["']?)([^\s"',}]{8,})/gi;

/** 따옴표 없는 값이 코드 표현식인가 — 코드 파일에서만 쓴다. */
function isCodeExpression(value: string, sepRaw: string): boolean {
  // 기존의 일반 표현식 판정은 구분자 뒤에 공백이 있는 값에만 적용한다.
  if (sepRaw.length < 2) return false;
  const sep = sepRaw.trim();
  const v = value.replace(/^\(+/, "").replace(/[;:.,)\]]+$/, "");
  if (/^[A-Za-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)*\(/.test(v)) return true; // 함수 호출 f(…) · a.b(…)
  if (/^[a-z_$][A-Za-z0-9_$]*(?:\.[A-Za-z_$][A-Za-z0-9_$]*)+$/.test(v)) return true; // 멤버 접근 deps.x
  if (sep === ":" && /^[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)*$/.test(v)) return true; // 타입 표기 TelegramSecret
  return false;
}

/** 코드 표현식 완화를 적용할 코드 파일 확장자 — 마크다운·설정·기타 파일은 적용하지 않는다. */
const CODE_FILE = /\.(?:ts|js|mjs|cjs|tsx|jsx|py)$/i;
type CodeLanguage = "python" | "javascript";
type DiffSide = "+" | "-";
type CodeMatch = { language?: CodeLanguage; start: number; hunk?: { start: number; side: DiffSide } };

export function isCodeFile(path: string): boolean {
  return CODE_FILE.test(path);
}

function codeLanguage(path: string): CodeLanguage | undefined {
  if (isCodeFile(path)) return /\.py$/i.test(path) ? "python" : "javascript";
}

const PYTHON_NAME = "[a-z_]+[0-9]{0,2}";
const PYTHON_ACCESS = new RegExp(`^${PYTHON_NAME}(?:\\.${PYTHON_NAME})+$`);
const PYTHON_CALL = new RegExp(`^${PYTHON_NAME}(?:\\.${PYTHON_NAME})*\\(`);
const OPTIONAL_CALL = /^[a-z_$][A-Za-z_$]*\d{0,2}(?:(?:\.|\?\.)[A-Za-z_$][A-Za-z_$]*\d{0,2})*(?:\?\.)?\(/;
const PROPERTY_IDENTIFIER = /^(?:[a-z]{2,12}(?:_[a-z]{2,12})+|[a-z]{2,12}(?:[A-Z][a-z]{1,11})+)\d{0,2}$/;

function hasPropertyBinding(text: string, before: number, identifier: string, hunk: CodeMatch["hunk"]): boolean {
  // 이름 모양을 흉내 낸 설정 값도 있다. 같은 파일이나 헝크의 앞 코드에서 표현식 바인딩을 확인한다.
  const declaration = new RegExp(`^[ \\t]*(?:\\+[ \\t]*["']|export[ \\t]+)?(?:const|let|var)[ \\t]+(?:${identifier}|\\{[ \\t]*${identifier}[ \\t]*\\})[ \\t]*=[ \\t]*(?:await[ \\t]+)?([^\\s"']+)`);
  const lines = text.slice(hunk?.start ?? 0, before).split("\n");
  for (const line of lines) {
    if (hunk && line[0] !== " " && line[0] !== hunk.side) continue;
    const match = declaration.exec(hunk ? line.slice(1) : line);
    if (match && isCodeExpression(match[1]!, "= ")) return true;
  }
  return false;
}

function isFileCodeExpression(text: string, match: RegExpMatchArray, code: CodeMatch): boolean {
  const [raw, separator = "", quote, value = ""] = match;
  if (!code.language || quote || /[\r\n]/.test(separator)) return false;
  if (code.language === "javascript" && separator.length > 1 && OPTIONAL_CALL.exec(value)?.[0].includes("?.")) return true;
  const start = match.index!;
  const end = start + raw.length;
  const lineStart = Math.max(code.start, text.lastIndexOf("\n", start - 1) + 1);
  const before = text.slice(lineStart, start);
  if (code.language === "python") {
    if (separator !== "=" || before.includes("#")) return false;
    const inline = /(?:\b[A-Za-z_]\w*\(|,)[ \t]*$/.test(before);
    if (inline) return PYTHON_CALL.test(value) || PYTHON_ACCESS.test(value) || /^token\)\.[a-z_]+$/.test(value);
    // 여러 줄 호출에서 인자 앞에는 들여쓰기가, 뒤에는 쉼표나 조건식이 온다.
    return /^[ \t]+$/.test(before) && PYTHON_ACCESS.test(value) &&
      /^[ \t]*(?:,|if\b)/.test(text.slice(end));
  }
  if (separator.trim() !== ":" || !PROPERTY_IDENTIFIER.test(value)) return false;
  const openingQuote = /[,{][ \t]*(["'])(?:[A-Za-z][A-Za-z0-9]*-)*$/.exec(before)?.[1];
  const closingQuote = /^[A-Za-z_-]+(["'])[ \t]*:/.exec(raw)?.[1];
  return openingQuote !== undefined && openingQuote === closingQuote && /^[ \t]*[,}]/.test(text.slice(end)) &&
    hasPropertyBinding(text, lineStart, value, code.hunk);
}

function isBenign(value: string, quote: string, sep: string, code: boolean): boolean {
  if (/^[A-Z][A-Z0-9_]*$/.test(value) || /^[$<{]/.test(value)) return true;
  return quote === "" && code && isCodeExpression(value, sep);
}

/** 자격증명과 구별되는 짧은 디자인 경로만 허용한다. 속성 전체를 제외하지 않는다. */
function isDesignTokenAttribute(text: string, index: number, value: string, quote: string): boolean {
  if (!/\sdata-$/.test(text.slice(Math.max(0, index - 6), index))) return false;
  if (quote !== '"' && quote !== "'") return false;
  if (value.length > 64 || /[a-z0-9]{17}/.test(value)) return false;
  // 닫는 따옴표가 같고 뒤에 속성/태그 경계가 있어야 한다. 길이를 제한해 큰 본문을 복사하지 않는다.
  const attribute = text.slice(index, index + 128).match(/^token\s*=\s*(["'])([^"']*)\1(?=\s|\/?>)/);
  if (!attribute || attribute[1] !== quote || attribute[2] !== value) return false;
  return /^(?:color|space|palette|radius|font-size|typography|shadow|font-weight|size|line-height|border-width|font|blur|angle|stop)\/[a-z0-9][a-z0-9-]{0,31}(?:\/[a-z0-9][a-z0-9-]{0,31})*$/.test(value);
}

/** 경로 없는 호출은 기존 공통 표현식만 판정한다. 파일 형식에 따른 판정은 fileHasSecret에서 한다. */
export function hasSecret(text: string, opts: { code?: boolean } = {}): boolean {
  const code = opts.code === true ? { start: 0 } : undefined;
  return scanSecret(text, () => code);
}

function scanSecret(text: string, codeAt: (start: number, end: number) => CodeMatch | undefined): boolean {
  if (SECRET.some((re) => re.test(text))) return true;
  for (const m of text.matchAll(SECRET_KV)) {
    const start = m.index!;
    const code = codeAt(start, start + m[0].length);
    if (isBenign(m[3]!, m[2]!, m[1]!, code !== undefined)) continue;
    if (code && isFileCodeExpression(text, m, code)) continue;
    if (!isDesignTokenAttribute(text, start, m[3]!, m[2]!)) return true;
  }
  return false;
}

type CodeRange = CodeMatch & { end: number };

// Git은 특수 문자가 있는 경로를 큰따옴표로 감싼다. 확장자 판정에는 이스케이프를 풀 필요가 없다.
function diffHeaderPath(line: string, marker: "---" | "+++", side: "a" | "b"): string | undefined {
  if (!line.startsWith(marker + " ")) return;
  const path = line.slice(4).split("\t", 1)[0]!;
  if (path === "/dev/null") return path;
  if (path.startsWith(side + "/") && path.length > 2) return path;
  if (/^"(?:[^"\\]|\\.)+"$/.test(path) && path.startsWith('"' + side + "/")) return path.slice(1, -1);
}

/** 유효한 헝크의 본문 줄만 코드 후보로 삼고 경로·헤더·헝크 밖 텍스트는 그대로 검사한다. */
function diffCodeLines(text: string): CodeRange[] {
  let offset = 0;
  const lines = text.split("\n").map((raw) => {
    const line = { text: raw.replace(/\r$/, ""), start: offset, end: offset + raw.length };
    offset = line.end + 1;
    return line;
  });
  const code: CodeRange[] = [];
  let paths: { before: CodeLanguage | undefined; after: CodeLanguage | undefined } | undefined;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!.text;
    const oldPath = diffHeaderPath(line, "---", "a");
    const newPath = oldPath && diffHeaderPath(lines[i + 1]?.text ?? "", "+++", "b");
    if (oldPath && newPath) {
      paths = { before: codeLanguage(oldPath), after: codeLanguage(newPath) };
      i++;
      continue;
    }
    const hunk = paths && /^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@(?: |$)/.exec(line);
    if (!paths || !hunk) {
      paths = undefined;
      continue;
    }
    let before = Number(hunk[1] ?? "1"), after = Number(hunk[2] ?? "1");
    if (!Number.isSafeInteger(before) || !Number.isSafeInteger(after)) {
      paths = undefined;
      continue;
    }
    const body: CodeRange[] = [];
    const hunkStart = lines[i]!.end + 1;
    const beforeHunk = { start: hunkStart, side: "-" } as const;
    const afterHunk = { start: hunkStart, side: "+" } as const;
    while (before > 0 || after > 0) {
      const next = lines[i + 1];
      if (next?.text === "\\ No newline at end of file") { i++; continue; }
      const mark = next?.text[0];
      if (!next || (mark !== " " && mark !== "-" && mark !== "+")) break;
      i++;
      if (mark !== "+") before--;
      if (mark !== "-") after--;
      if (before < 0 || after < 0) break;
      if (paths.after && (mark === "+" || paths.before)) {
        const language = mark === "+" || paths.before === paths.after ? paths.after : mark === "-" ? paths.before : undefined;
        body.push({ start: next.start + 1, end: next.end, language, hunk: mark === "-" ? beforeHunk : afterHunk });
      }
    }
    if (before === 0 && after === 0) {
      for (const row of body) code.push(row);
      if (lines[i + 1]?.text === "\\ No newline at end of file") i++;
    } else {
      paths = undefined;
    }
  }
  return code;
}

function diffHasSecret(text: string, lines = diffCodeLines(text)): boolean {
  let row = 0;
  return scanSecret(text, (start, end) => {
    while (lines[row] && lines[row]!.end <= start) row++;
    const line = lines[row];
    if (line && start >= line.start && end <= line.end) return line;
  });
}

function reviewRecordHasSecret(text: string): boolean {
  try { JSON.parse(text); } catch { return hasSecret(text); }
  if (!text.trimStart().startsWith("{")) return hasSecret(text);

  // JSON.parse의 결과만 보면 중복 키에서 밀려난 값이 사라진다. 각 원문 토큰을 순서대로 검사한다.
  const tokens = /("(?:[^"\\]|\\.)*")([ \t\r\n]*:)?|[{}\[\]]/g;
  let depth = 0;
  let section = "";
  let key: { name: string; end: number } | undefined;
  let scannedTo = 0;
  const strict: string[] = [];
  for (const token of text.matchAll(tokens)) {
    const [raw, quoted, colon] = token;
    if (quoted === undefined) {
      depth += raw === "{" || raw === "[" ? 1 : -1;
      key = undefined;
      continue;
    }
    const value: string = JSON.parse(quoted);
    const start = token.index!;
    if (colon !== undefined) {
      if (hasSecret(value)) return true;
      if (depth === 1) section = value;
      key = { name: value, end: start + raw.length };
      continue;
    }
    const name = key && !text.slice(key.end, start).trim() ? key.name : undefined;
    key = undefined;
    const isDiffField = depth === 2 && (section === "review" && name === "snapshot" || section === "result" && name === "text");
    const code = isDiffField ? diffCodeLines(value) : [];
    if (!code.length) {
      if (hasSecret(value) || name !== undefined && hasSecret(`${JSON.stringify(name)}: ${JSON.stringify(value)}`)) return true;
      continue;
    }
    if (diffHasSecret(value, code)) return true;
    strict.push(text.slice(scannedTo, start), '""');
    scannedTo = start + raw.length;
  }
  strict.push(text.slice(scannedTo));
  return hasSecret(strict.join(""));
}

/** 파일 형식이 보존하는 원본 코드 줄에만 기존 코드 표현식 판정을 쓴다. */
export function fileHasSecret(file: string, text: string): boolean {
  if (/\.(?:diff|patch)$/i.test(file)) return diffHasSecret(text);
  if (/(?:^|[/\\])review-records[/\\][^/\\]+\.json$/i.test(file) || /(?:^|[/\\])H-[^/\\]+\.json$/i.test(file)) return reviewRecordHasSecret(text);
  const language = codeLanguage(file);
  const code = language ? { start: 0, language } : undefined;
  return scanSecret(text, () => code);
}


/** 비밀로 보이는 값을 [제거됨]으로 바꾼다 — 외부 콘텐츠를 저장하기 전에(pace scout). 판정 규칙은 hasSecret과 같다. */
export function redactSecrets(text: string): string {
  // END 줄이 없으면 빈 줄이나 텍스트 끝까지 지운다 — 머리만 지우면 키 본문이 남고 hasSecret도 더는 잡지 못한다.
  // 옛 암호화 PEM은 머리 줄(Proc-Type:·DEK-Info:)과 빈 줄 뒤에 본문이 오므로 그 머리 블록은 함께 넘는다. CRLF도 같다.
  let out = text.replace(
    /-----BEGIN [A-Z ]*PRIVATE KEY-----(?:[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----|(?:(?:\r?\n[A-Za-z][A-Za-z-]*:[^\r\n]*)+\r?\n[ \t]*(?=\r?\n))?[\s\S]*?(?=\r?\n[ \t]*\r?\n|$))/g,
    "[제거됨]",
  );
  for (const re of SECRET) out = out.replace(new RegExp(re.source, "g"), "[제거됨]");
  return out.replace(SECRET_KV, (match, sep: string, quote: string, value: string, offset: number, input: string) => (
    isBenign(value, quote, sep, false) || isDesignTokenAttribute(input, offset, value, quote) ? match : match.replace(value, "[제거됨]")
  ));
}
