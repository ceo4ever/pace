import { readFileSync } from "node:fs";
import { assessStructuredReview } from "/Volumes/Data/AIStudio/workspace/pace/src/agent/structured-review.ts";
const dir = "/Volumes/Data/AIStudio/workspace/pace.wt/P019/projects/P019_261128_프로젝트_대시보드와_E2E_시나리오_뷰어/tasks/T01_대시보드_데이터_생성/review-records/";
const fence = /^```pace-review[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*\r?$/m;
function variant(text: string, edit: (j: any) => void): string {
  const m = fence.exec(text)!; const j = JSON.parse(m[1]!); edit(j);
  return text.replace(m[1]!, JSON.stringify(j));
}
for (const n of [1, 2, 3, 4, 5, 6]) {
  const rec = JSON.parse(readFileSync(dir + `R${n}.json`, "utf8"));
  const text: string = rec.result.text; const crit: string[] = rec.review.required_criteria;
  const lines = rec.review.snapshot.split("\n").length;
  const run = (t: string, perm = false) => { const a = assessStructuredReview("pre", t, crit, perm ? lines : undefined);
    return `${a.verdict}(blocking ${a.findings?.filter((f) => f.effective === "blocking").length}, gaps ${[...a.evidence!.criteria.filter((c) => c.state !== "present").map((c) => c.id), ...a.evidence!.issues].join("·") || "-"})`; };
  const a = run(text, true);
  const b = run(variant(text, (j) => { for (const f of j.findings) if (f.category === "detection" && f.severity === "blocking") f.severity = "should_fix"; }));
  const c = run(variant(text, (j) => { for (const f of j.findings) if (f.category === "detection" && f.severity === "blocking") f.severity = "should_fix";
    for (const x of j.criteria) { x.state = "present"; x.observation = x.observation || "관측"; } }));
  const d = run(variant(text, (j) => { for (const f of j.findings) if (f.category === "detection") f.category = "coverage"; }));
  console.log(`R${n} 원장=${rec.review.verdict} | 그대로(허가 포함): ${a} | detection→should_fix: ${b} | +기준 present: ${c} | detection 키 제거 가정: ${d}`);
}
