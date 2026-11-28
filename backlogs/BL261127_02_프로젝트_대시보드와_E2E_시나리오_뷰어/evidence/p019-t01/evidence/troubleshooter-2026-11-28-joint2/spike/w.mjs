// 스파이크 작업자: node w.mjs <dir> <mode> <role> <id> <stallMs> <capMs>
// mode: S(제안: 수집은 잠금 밖, 순번 비교 게시) | Smut(순번 비교 삭제) | Searly(토큰을 수집 때 읽어 이월) | P4(현 TASK: 수집 내내 잠금, 기록 대기 상한 초과 시 포기)
import fs from 'node:fs'; import path from 'node:path';
const [,, dir, mode, role, id, stallArg, capArg] = process.argv;
const stall = Number(stallArg), cap = Number(capArg);
const sleep = (ms) => { if (ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const out = path.join(dir, 'out'), lock = path.join(out, '.lock'), seqf = path.join(out, '.seq'), data = path.join(out, 'data.json');
function acquire(limit) { const end = Date.now() + limit; for (;;) { try { fs.mkdirSync(lock); return true; } catch (e) { if (e.code !== 'EEXIST') throw e; if (Date.now() >= end) return false; sleep(1); } } }
const release = () => fs.rmdirSync(lock);
const readData = () => { try { return JSON.parse(fs.readFileSync(data, 'utf8')); } catch { return { seq: 0, events: [], tokens: { at: 0, v: 0 } }; } };
const atomic = (file, text) => { const tmp = path.join(out, `.tmp-${process.pid}-${Math.random().toString(16).slice(2)}`); fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); };
const collect = () => fs.readFileSync(path.join(dir, 'log.jsonl'), 'utf8').split('\n').filter(Boolean);
const scan = () => ({ at: Date.now(), v: Number(fs.readFileSync(path.join(dir, 'home-tokens'), 'utf8')) });
const base = mode.replace(/^(S)(max|hlc)$/, '$1');   // Smax·Shlc는 순번 받는 식만 다르고 나머지는 S와 같다
const ticket = () => { if (!acquire(2000)) throw new Error('short lock'); try { let n = 0; try { n = Number(fs.readFileSync(seqf, 'utf8')) || 0; } catch {}
  if (mode === 'Smax') n = Math.max(n, readData().seq);
  const next = mode === 'Shlc' ? Math.max(n + 1, Date.now()) : n + 1;
  atomic(seqf, String(next)); return next; } finally { release(); } };
const res = { id, role, mode, collects: 0, result: '', waitedMs: 0, regenMs: 0 };
if (role === 'record') fs.appendFileSync(path.join(dir, 'log.jsonl'), id + '\n');
const t0 = Date.now();
if (mode === 'P4') {
  const w0 = Date.now(); const got = acquire(role === 'manual' ? 60000 : cap); res.waitedMs = Date.now() - w0;
  if (!got) res.result = 'gaveup';
  else try {
    const pub = readData(); const tokens = role === 'manual' ? scan() : pub.tokens;
    const events = collect(); res.collects++; sleep(stall);
    atomic(data, JSON.stringify({ seq: pub.seq + 1, events, tokens, by: id })); res.result = 'published';
  } finally { release(); }
} else {
  const fresh = role === 'manual' ? scan() : null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const seq = ticket();
    const early = readData().tokens;                    // Searly 변이만 사용
    const events = collect(); res.collects++; if (attempt === 0) sleep(stall);
    if (!acquire(2000)) { res.result = 'gaveup'; break; }
    try {
      const pub = readData();
      if (mode !== 'Smut' && pub.seq > seq) { res.result = 'dropped'; }
      else {
        const tokens = role === 'manual' ? (pub.tokens.at > fresh.at ? pub.tokens : fresh) : (mode === 'Searly' ? early : pub.tokens);
        atomic(data, JSON.stringify({ seq, events, tokens, by: id })); res.result = 'published';
      }
    } finally { release(); }
    if (res.result === 'published' || role !== 'manual') break;   // 기록 모드는 수집 1회로 끝, 수동만 새 순번으로 다시
  }
  if (role === 'manual' && res.result === 'published') { const opened = readData(); res.openedHas = { seq: opened.seq, tokens: opened.tokens.v, events: opened.events.length }; }
}
res.regenMs = Date.now() - t0;
process.stdout.write(JSON.stringify(res) + '\n');
