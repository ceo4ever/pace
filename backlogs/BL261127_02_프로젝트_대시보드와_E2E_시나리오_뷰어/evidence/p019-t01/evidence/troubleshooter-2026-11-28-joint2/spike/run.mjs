import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)); const W = path.join(here, 'w.mjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function fresh() { const dir = fs.mkdtempSync(path.join(here, 'run-')); fs.mkdirSync(path.join(dir, 'out')); fs.writeFileSync(path.join(dir, 'log.jsonl'), 'e0\n'); fs.writeFileSync(path.join(dir, 'home-tokens'), '1');
  fs.writeFileSync(path.join(dir, 'out', 'data.json'), JSON.stringify({ seq: 0, events: ['e0'], tokens: { at: 1, v: 1 } })); return dir; }
const start = (dir, mode, role, id, stall, cap = 400) => new Promise((resolve) => { const p = spawn(process.execPath, [W, dir, mode, role, id, String(stall), String(cap)]); let o = ''; p.stdout.on('data', (d) => o += d); p.stderr.on('data', (d) => o += d); p.on('exit', () => { try { resolve(JSON.parse(o)); } catch { resolve({ id, error: o }); } }); });
const final = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'out', 'data.json'), 'utf8'));
// F6 재현: 수동이 사건을 읽은 직후 멈춤 → 그동안 기록 명령 R1 성공 → 수동 재개. 추가 명령 없이 R1이 자료에 있는가, 새 토큰(100)이 있는가
async function f6(mode) { const dir = fresh(); fs.writeFileSync(path.join(dir, 'home-tokens'), '100');
  const m = start(dir, mode, 'manual', 'M', 1200); await wait(300); const r = start(dir, mode, 'record', 'R1', 0, 400);
  const [rm, rr] = await Promise.all([m, r]); const d = final(dir);
  return { mode, lastRecordInData: d.events.includes('R1'), tokens: d.tokens.v, manual: rm.result, manualCollects: rm.collects, record: rr.result, recordRegenMs: rr.regenMs, recordWaitedMs: rr.waitedMs }; }
// 토큰 양방향: 수동(순번 낮음)이 먼저 게시한 뒤, 먼저 수집을 끝내고 멈춰 있던 기록(순번 높음)이 게시 → 새 토큰이 남아야 한다
async function tok(mode) { const dir = fresh(); fs.writeFileSync(path.join(dir, 'home-tokens'), '100');
  const m = start(dir, mode, 'manual', 'M', 400); await wait(150); const r = start(dir, mode, 'record', 'R1', 900, 5000);
  const [rm, rr] = await Promise.all([m, r]); const d = final(dir);
  return { mode, tokensAfterRecord: d.tokens.v, lastRecordInData: d.events.includes('R1'), manual: rm.result, record: rr.result }; }
async function stress(mode, rounds, n, chaos = false) { let lost = 0, lostRounds = 0, maxRegen = 0, maxCollects = 0, gaveup = 0, dropped = 0, staleTokens = 0;
  for (let i = 0; i < rounds; i++) { const dir = fresh(); fs.writeFileSync(path.join(dir, 'home-tokens'), '100'); const ps = [];
    for (let k = 0; k < n; k++) { await wait(Math.random() * 40); ps.push(start(dir, mode, 'record', `r${k}`, Math.floor(Math.random() * 150), 400)); if (k === 2) ps.push(start(dir, mode, 'manual', 'M', Math.floor(Math.random() * 800))); }
    let stop = false; const killer = chaos ? (async () => { while (!stop) { await wait(25); try { fs.rmSync(path.join(dir, 'out', '.seq')); } catch {} } })() : null;
    const rs = await Promise.all(ps); stop = true; await killer; const d = final(dir); const miss = Array.from({ length: n }, (_, k) => `r${k}`).filter((x) => !d.events.includes(x));
    lost += miss.length; if (miss.length) lostRounds++; if (d.tokens.v !== 100) staleTokens++;
    for (const r of rs) { if (r.role === 'record') { maxRegen = Math.max(maxRegen, r.regenMs); maxCollects = Math.max(maxCollects, r.collects); } if (r.result === 'gaveup') gaveup++; if (r.result === 'dropped') dropped++; }
    fs.rmSync(dir, { recursive: true, force: true }); }
  return { mode, chaosDeleteSeq: chaos, rounds, writersPerRound: n, roundsWithLostRecord: lostRounds, lostRecords: lost, roundsWithStaleTokens: staleTokens, gaveup, droppedAsOlder: dropped, maxRecordRegenMs: maxRegen, maxRecordCollects: maxCollects }; }
const which = process.argv[2];
if (which === 'f6') for (const m of ['S', 'Smut', 'P4']) console.log(JSON.stringify(await f6(m)));
if (which === 'tok') for (const m of ['S', 'Searly', 'P4']) console.log(JSON.stringify(await tok(m)));
if (which === 'stress') for (const m of ['S', 'Smut', 'P4']) console.log(JSON.stringify(await stress(m, Number(process.argv[3] ?? 20), Number(process.argv[4] ?? 12))));

if (which === 'chaos') for (const m of ['S', 'Smax', 'Shlc']) console.log(JSON.stringify(await stress(m, Number(process.argv[3] ?? 20), Number(process.argv[4] ?? 12), true)));
if (which === 'hlc') console.log(JSON.stringify(await stress('Shlc', Number(process.argv[3] ?? 20), Number(process.argv[4] ?? 12), false)), JSON.stringify(await f6('Shlc')), JSON.stringify(await tok('Shlc')));
