import { spawnSync } from 'node:child_process';
const [,, pace, cwd, slowPath, home] = process.argv;
const t0 = Date.now();
const r = spawnSync(pace, ['project', 'stats', 'P017'], { cwd, timeout: 3000, encoding: 'utf8', env: { ...process.env, PATH: `${slowPath}:${process.env.PATH}`, PACE_HOME: home } });
console.log(JSON.stringify({ wallMs: Date.now() - t0, status: r.status, signal: r.signal, error: r.error?.code ?? null }));
