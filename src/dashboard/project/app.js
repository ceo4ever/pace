"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const count = new Intl.NumberFormat("ko-KR");
  const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "short", timeStyle: "medium" });
  const timestamp = (value) => Number.isFinite(Date.parse(value)) ? date.format(new Date(value)) : "—";
  const minutes = (value) => Number.isFinite(value) ? (value / 60_000).toFixed(1) + "분" : "기록 없음";
  const viewedAt = Date.now();
  const elapsed = (value) => {
    const total = Math.max(0, Math.floor((viewedAt - Date.parse(value)) / 60_000));
    const days = Math.floor(total / (24 * 60));
    const hours = Math.floor(total / 60) % 24;
    const remainder = total % 60;
    return [days && days + "일", hours && hours + "시간", remainder && remainder + "분"].filter(Boolean).join(" ") || "1분 미만";
  };
  const states = [
    ["waiting", "대기"],
    ["running", "진행"],
    ["review", "검토"],
    ["done", "완료"],
  ];
  const periodNames = { running: "작업", review: "검토", question: "질문 대기", blocked: "게이트 실패" };
  const gateEvents = (events) => events.filter((event) => event.type === "gate" && typeof event.ok === "boolean");

  function kpi(label, value, description) {
    const tile = node("article", undefined, "pd-tile");
    tile.append(node("p", label, "pd-caption"), node("b", value), node("p", description, "pd-caption"));
    return tile;
  }

  function renderKpis(project) {
    const tasks = project.flow;
    const counts = Object.fromEntries(states.map(([state]) => [state, tasks.filter((task) => task.state === state).length]));
    const time = project.metrics.project;
    const lastFailure = gateEvents(project.events).findLast((event) => !event.ok);
    const questions = project.suggestions.filter((item) => item.kind === "question");
    byId("project-kpis").replaceChildren(
      kpi("태스크", counts.done + " / " + tasks.length, "진행 " + counts.running + " · 검토 " + counts.review + " · 대기 " + counts.waiting),
      kpi("경과", minutes(time.durationMs), time.start ? timestamp(time.start) + " 착수" : "착수 기록 없음"),
      kpi("게이트 실패", count.format(time.gateFailures), lastFailure ? [lastFailure.t, lastFailure.msg].filter(Boolean).join(" · ") : "실패 기록 없음"),
      kpi("열린 질문", count.format(questions.length), questions.length ? "가장 오래된 질문 " + elapsed(questions[0].evidence.at) : "답 대기 질문 없음"),
      kpi("E2E 기준 증명", "—", "E2E 기록 없음"),
    );
  }

  function renderBoard(project) {
    const tasks = project.flow;
    const gates = gateEvents(project.events);
    const columns = states.map(([state, name]) => {
      const lane = node("section", undefined, "pd-lane");
      const items = tasks.filter((task) => task.state === state);
      lane.append(node("h3", name + " " + count.format(items.length)));
      for (const task of items) {
        const card = node("article", undefined, "pd-task");
        card.append(node("strong", task.id), node("p", task.name));
        if (task.questionPending && task.state !== "done") {
          card.append(node("span", "막힘", "pd-badge pending"), node("p", "답 대기 질문", "pd-caption"));
        }
        if (task.gateFailed) {
          const failed = gates.filter((event) => event.t === task.id && !event.ok);
          card.append(node("span", "실패", "pd-badge error"));
          if (failed.length) card.append(node("p", "게이트 " + failed.length + " · " + failed.at(-1).msg, "pd-caption"));
        }
        lane.append(card);
      }
      return lane;
    });
    byId("project-board").replaceChildren(...columns);
  }

  function renderGantt(tasks, generated) {
    const gantt = byId("project-gantt");
    gantt.replaceChildren();
    const legend = node("div", undefined, "pd-gantt-legend");
    for (const [kind, label] of Object.entries(periodNames)) {
      const item = node("span", label);
      item.dataset.period = kind;
      legend.append(item);
    }
    gantt.append(legend);
    if (tasks.length === 0) {
      gantt.append(node("p", "기록된 태스크 없음", "pd-caption"));
      return;
    }
    const generatedAt = Date.parse(generated);
    const periods = tasks.flatMap((task) => task.periods);
    const begin = periods.reduce((first, period) => Math.min(first, Date.parse(period.start)), Infinity);
    const latest = periods.reduce((last, period) => Math.max(last, period.end ? Date.parse(period.end) : generatedAt), -Infinity);
    const openedAt = Date.now();
    const finish = latest;
    const span = Math.max(finish - begin, 1);
    const percentage = (value) => Math.min(100, Math.max(0, 100 * (value - begin) / span)) + "%";
    for (const task of tasks) {
      const row = node("div", undefined, "pd-gantt-row");
      row.append(node("span", task.id + " " + task.name));
      if (!task.periods.length) {
        row.append(node("span", "미착수", "pd-caption"));
        gantt.append(row);
        continue;
      }
      const track = node("div", undefined, "pd-gantt-track");
      const descriptions = [];
      for (const period of task.periods) {
        const bar = node("span");
        bar.dataset.period = period.state;
        bar.style.left = percentage(Date.parse(period.start));
        bar.style.right = "calc(100% - " + percentage(period.end ? Date.parse(period.end) : generatedAt) + ")";
        bar.title = periodNames[period.state] + " · " + timestamp(period.start) + " – " + (period.end ? timestamp(period.end) : "기록 중");
        descriptions.push(bar.title);
        track.append(bar);
      }
      if (Number.isFinite(begin)) {
        const marker = node("span", undefined, "pd-gantt-current");
        marker.style.left = percentage(openedAt);
        marker.title = "현재 " + timestamp(new Date(openedAt).toISOString());
        track.append(marker);
      }
      track.setAttribute("role", "img");
      track.setAttribute("aria-label", descriptions.join(", "));
      row.append(track);
      gantt.append(row);
    }
    if (Number.isFinite(begin)) {
      gantt.append(node("p", "현재 " + timestamp(new Date(openedAt).toISOString()) + " · 눈금 " + timestamp(new Date(begin).toISOString()) + "–" + timestamp(new Date(finish).toISOString()), "pd-caption"));
    }
  }

  function panel(label, rows, empty = "기록 없음") {
    const card = node("article", undefined, "pd-panel");
    card.append(node("h3", label));
    const list = node("ul");
    for (const row of rows) list.append(node("li", row));
    card.append(rows.length ? list : node("p", empty, "pd-caption"));
    return card;
  }

  function renderTokens(tokens) {
    const lines = [];
    if (tokens) {
      const seen = new Set();
      for (const role of tokens.roles) {
        for (const item of role.outputTokens) {
          if (item.output === null) continue;
          lines.push(role.name + " · " + item.tool + " " + count.format(item.output));
          seen.add(role.name + "/" + item.tool);
        }
      }
      if (tokens.agentCalls?.state === "recorded") for (const group of tokens.agentCalls.groups) {
        const tool = ({ claude: "Claude Code", codex: "Codex", gemini: "Gemini CLI" })[group.engine] ?? group.engine;
        if (group.outputTokens.known === null || seen.has(group.agent + "/" + tool)) continue;
        lines.push(group.agent + " · " + (tool ?? "도구 미확인") + " " + count.format(group.outputTokens.known));
      }
      for (const [name, rows] of [["작업자", tokens.tokens], ["코디네이터", tokens.coordinatorTokens]]) {
        for (const token of rows) if (token.status === "recorded") {
          lines.push(name + " · " + token.tool + " " + count.format(token.usage.output));
        }
      }
    }
    const card = panel("역할·도구별 출력 토큰", lines, tokens ? "집계된 사용량 기록 없음" : "아직 집계 안 됨 — 수동 재생성 때 채움");
    if (tokens) {
      const time = node("time", "토큰 집계 " + timestamp(tokens.countedAt), "pd-caption");
      time.dateTime = tokens.countedAt;
      time.title = tokens.countedAt;
      card.querySelector("h3").after(time);
    }
    return card;
  }

  function renderAnalysis(project) {
    const { metrics, flow, events } = project;
    const time = metrics.project;
    const components = panel("시간 구성", [
      "작업 경과 " + minutes(time.workMs),
      "질문 대기 " + minutes(time.questionWaitMs),
      "미응답 추가 가능 대기 " + minutes(time.pendingQuestionWaitMs),
      "병합 승인 대기 " + minutes(time.mergeWaitMs),
    ]);
    const gates = gateEvents(events);
    const reviewRows = [project.id, ...flow.map(({ id }) => id)].flatMap((id) => {
      const checks = gates.filter((event) => (event.t ?? project.id) === id);
      const review = metrics.reviews.find((entry) => entry.task === id);
      if (!checks.length && !review) return [];
      const checksText = checks.length ? checks.filter((event) => event.ok).length + "/" + checks.length + " 통과" : "";
      const findings = review ? "blocking " + review.blocking + " · should_fix " + review.shouldFix + " · 테스터 실패 " + review.testerFailures : "";
      return [id + " " + [checksText, findings].filter(Boolean).join(" · ")];
    });
    const notes = events.filter((event) => event.type === "note" || event.data?.notices)
      .toReversed().map((event) => [
        timestamp(event.ts), event.t,
        event.type === "note" ? event.by + " 메모" : "알림 " + event.data.notices + "건",
        event.msg,
      ].filter(Boolean).join(" · "));
    const activity = panel("에이전트 메모·알림", notes);
    activity.classList.add("pd-notes");
    byId("project-analysis").replaceChildren(components, panel("게이트·리뷰", reviewRows), renderTokens(project.tokens), activity);
  }

  function renderSuggestions(suggestions) {
    const panel = byId("project-suggestions");
    panel.replaceChildren();
    if (!suggestions.length) {
      panel.append(node("p", "제안 없음", "pd-empty"));
      return;
    }
    const questions = suggestions.filter((item) => item.kind === "question");
    const unlinked = suggestions.filter((item) => item.kind === "unlinked");
    const others = suggestions.filter((item) => item.kind === "gate" || item.kind === "backlog");
    if (questions.length) panel.append(node("p", "경과 기준 " + timestamp(new Date(viewedAt).toISOString()), "pd-caption"));
    for (const [title, items] of [["답 대기 질문 · 오래된 순", questions], [null, unlinked], ["그 밖의 제안", others]]) {
      if (!items.length) continue;
      const group = node("section", undefined, "pd-suggestion-group");
      if (title) group.append(node("h3", title));
      for (const item of items) {
        const card = node("article", undefined, "pd-suggestion");
        card.dataset.kind = item.kind;
        const at = item.evidence.at;
        if (item.kind === "question") card.append(node("strong", elapsed(at) + " 경과" + (item.task ? " · " + item.task : "")));
        card.append(node("p", item.title + (item.kind === "gate" && item.task ? " · " + item.task : "")));
        if (item.detail) card.append(node("p", item.detail, "pd-caption"));
        const label = "근거 · " + item.evidence.file + (at ? " · " + timestamp(at) : "");
        const href = new URL(item.evidence.href);
        if (href.protocol === "file:") {
          const link = node("a", label, "pd-caption");
          link.href = href.href;
          link.target = "_blank";
          link.rel = "noopener";
          card.append(link);
        }
        group.append(card);
      }
      panel.append(group);
    }
  }

  function renderProject(project, generated) {
    renderKpis(project);
    renderBoard(project);
    renderGantt(project.flow, generated);
    renderAnalysis(project);
    renderSuggestions(project.suggestions);
  }

  const data = window.PACE_PROJECT_DASHBOARD;
  const choice = byId("project-choice");
  const content = byId("project-content");
  const status = byId("project-status");
  function showError() {
    byId("generated-label").textContent = "데이터 기준 시각 없음";
    byId("generated-label").removeAttribute("title");
    byId("generated-detail").textContent = "자료를 읽지 못함";
    choice.disabled = true;
    content.hidden = true;
    status.hidden = false;
  }
  if (!Array.isArray(data?.projects) || !Number.isFinite(Date.parse(data.generated))) {
    showError();
    return;
  }
  const generatedLabel = byId("generated-label");
  generatedLabel.textContent = "데이터 기준 " + timestamp(data.generated);
  generatedLabel.title = data.generated;
  byId("generated-detail").textContent = "자료 생성 시각 · 저장소 생성본";
  if (!data.projects.length) {
    byId("status-title").textContent = "프로젝트 없음";
    byId("status-detail").textContent = "저장소에 표시할 프로젝트가 없습니다.";
    byId("status-rebuild").hidden = true;
    return;
  }
  if (!data.projects.every((item) => item && /^P\d{3}$/.test(item.id) && typeof item.name === "string")) {
    showError();
    return;
  }
  const options = data.projects.map((item) => {
    const option = node("option", item.id + " " + item.name);
    option.value = item.id;
    return option;
  });
  choice.replaceChildren(...options);
  choice.disabled = false;
  const selectedId = location.hash.slice(1);
  const initial = data.projects.find((project) => project.id === selectedId) ??
    data.projects.findLast((project) => project.state === "진행") ?? data.projects.at(-1);
  choice.value = initial.id;
  function update() {
    const selected = data.projects.find((project) => project.id === choice.value);
    try {
      renderProject(selected, data.generated);
      content.hidden = false;
      status.hidden = true;
    } catch {
      showError();
    }
  }
  choice.addEventListener("change", () => {
    history.replaceState(null, "", "#" + choice.value);
    update();
  });
  update();
})();
