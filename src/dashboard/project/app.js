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
  const periodNames = { running: "작업", question: "질문 대기", call: "호출", reviewer: "검토·검증 호출" };
  const markerNames = { review: "검토", gate: "게이트" };
  const resultNames = { pass: "통과", fail: "실패" };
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

  const seconds = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3 });
  const pointDate = new Intl.DateTimeFormat("ko-KR", {
    year: "2-digit", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3,
  });
  const clock = (ms) => Math.abs(ms) <= 8_640_000_000_000_000 ? date.format(ms) : "표시 범위 밖";
  const duration = (ms) => {
    const wholeMinutes = Math.floor(ms / 60_000);
    return [wholeMinutes ? count.format(wholeMinutes) + "분" : "", seconds.format((ms % 60_000) / 1000) + "초"].filter(Boolean).join(" ");
  };
  const taskLabel = (task) => task ?? "태스크 없음";
  const callStatus = (calls) => !calls ? "호출 원장 자료는 다음 갱신 때 표시됩니다" : calls.state === "unreadable" ? "호출 원장을 읽을 수 없음" : "기록 없음";

  const two = (value) => String(value).padStart(2, "0");
  const cardClock = (ms, millis = false) => {
    const at = new Date(ms);
    if (!Number.isFinite(at.getTime())) return "표시 범위 밖";
    const text = two(at.getMonth() + 1) + "-" + two(at.getDate()) + " " + two(at.getHours()) + ":" + two(at.getMinutes()) + ":" + two(at.getSeconds());
    return millis ? text + "." + String(at.getMilliseconds()).padStart(3, "0") : text;
  };
  const cardDuration = (ms) => ms < 3_600_000 ? duration(ms)
    : count.format(Math.floor(ms / 3_600_000)) + "시간 " + Math.floor(ms % 3_600_000 / 60_000) + "분 " + seconds.format((ms % 60_000) / 1000) + "초";
  const timelineCards = new WeakMap();
  const timelineCard = node("div", undefined, "pd-gantt-card");
  // The same text is in the list under each chart, so the card is visual only.
  timelineCard.setAttribute("aria-hidden", "true");
  timelineCard.hidden = true;
  document.body.append(timelineCard);
  let cardOwner = null;
  let cardPinned = false;
  function cardRow(list, label, value) {
    list.append(node("dt", label), node("dd", value));
  }
  function showTimelineCard(owner, pinned = false) {
    const card = timelineCards.get(owner);
    if (!card) return;
    const list = node("dl");
    if ("at" in card) cardRow(list, "시각", cardClock(card.at, true));
    else {
      cardRow(list, "시작", cardClock(card.start));
      cardRow(list, "종료", card.finish === "end" ? cardClock(card.end)
        : card.finish === "through" ? "답변 기록 없음(" + cardClock(card.end) + "까지)"
          : "진행 중(기준 시각 " + cardClock(card.end) + ")");
      cardRow(list, "걸린 시간", cardDuration(card.durationMs));
    }
    timelineCard.replaceChildren(node("strong", card.name), list);
    cardPinned = pinned || (owner === cardOwner && cardPinned);
    cardOwner = owner;
    timelineCard.hidden = false;
    const gap = 6, edge = 8;
    const target = owner.getBoundingClientRect();
    const { width, height } = timelineCard.getBoundingClientRect();
    const viewWidth = document.documentElement.clientWidth, viewHeight = document.documentElement.clientHeight;
    const left = Math.min(Math.max(edge, target.left + target.width / 2 - width / 2), viewWidth - width - edge);
    let top = target.bottom + gap;
    if (top + height > viewHeight - edge) top = target.top - height - gap;
    timelineCard.style.left = Math.max(edge, left) + "px";
    timelineCard.style.top = Math.max(edge, top) + "px";
  }
  function hideTimelineCard() {
    timelineCard.hidden = true;
    cardOwner = null;
    cardPinned = false;
  }
  document.addEventListener("mouseover", (event) => {
    if (timelineCards.has(event.target) && event.target !== cardOwner) showTimelineCard(event.target);
  });
  document.addEventListener("mouseout", (event) => {
    if (event.target === cardOwner && !cardPinned && document.activeElement !== cardOwner) hideTimelineCard();
  });
  document.addEventListener("focusin", (event) => {
    if (timelineCards.has(event.target)) showTimelineCard(event.target);
  });
  document.addEventListener("focusout", (event) => {
    if (event.target === cardOwner && !cardPinned) hideTimelineCard();
  });
  document.addEventListener("pointerdown", (event) => {
    if (timelineCards.has(event.target)) showTimelineCard(event.target, true);
    else if (cardOwner) hideTimelineCard();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cardOwner) hideTimelineCard();
  });
  addEventListener("scroll", () => { if (cardOwner) hideTimelineCard(); }, { capture: true, passive: true });
  addEventListener("resize", () => { if (cardOwner) hideTimelineCard(); });

  // Card fields stay separate from `text`, which the readable list below the chart uses.
  function timelinePeriod(kind, start, end, label, endText = clock(end), card = { name: label, finish: "end" }) {
    const durationMs = Math.max(0, end - start);
    return { kind, start, end: start + durationMs, text: label + " · " + clock(start) + " → " + endText + " · " + duration(durationMs), card: { ...card, start, end: start + durationMs, durationMs } };
  }

  function timelineMarker({ kind, at, result, task }) {
    const start = Date.parse(at);
    const name = markerNames[kind] + " · " + (resultNames[result] ?? "결과 기록 없음");
    return { kind, start, end: start, result, marker: true, text: markerNames[kind] + " " + (resultNames[result] ?? "결과 기록 없음") + " · " + pointDate.format(start), card: { name: task ? task + " · " + name : name, at: start } };
  }

  function timelineTrack(items, percentage, markerGap) {
    const lanes = [];
    const chart = node("div", undefined, "pd-gantt-tracks");
    for (const item of items.toSorted((left, right) => left.start - right.start)) {
      const { start, end, kind, result, marker, text } = item;
      let lane = lanes.find((entry) => marker || entry.marker
        ? entry.end + markerGap < start
        : entry.end < start || (entry.end === start && entry.start < start && start < end));
      if (!lane) {
        lane = { track: node("div", undefined, "pd-gantt-track") };
        lanes.push(lane);
        chart.append(lane.track);
      }
      lane.start = start;
      lane.end = end;
      lane.marker = marker;
      const itemNode = node("span");
      itemNode.style.left = percentage(start);
      itemNode.tabIndex = 0;
      itemNode.setAttribute("role", "img");
      itemNode.setAttribute("aria-label", text);
      timelineCards.set(itemNode, item.card);
      if (marker) {
        itemNode.dataset.marker = kind;
        if (result) itemNode.dataset.result = result;
      } else {
        itemNode.dataset.period = kind;
        if (end === start) itemNode.style.left = "min(" + percentage(start) + ", calc(100% - 2px))";
        itemNode.style.right = "calc(100% - " + percentage(end) + ")";
      }
      lane.track.append(itemNode);
    }
    const current = node("div", undefined, "pd-gantt-current");
    current.style.left = percentage(viewedAt);
    current.title = "현재 " + clock(viewedAt);
    chart.append(current);
    return chart;
  }

  function timelineRow(label, items, percentage, markerGap, { empty, note, collapsible, heading = "h3" } = {}) {
    const row = node("section", undefined, "pd-gantt-row");
    row.append(node(heading, label, "pd-gantt-label"));
    const content = node("div", undefined, "pd-gantt-entry");
    if (items.length) {
      content.append(timelineTrack(items, percentage, markerGap));
      const list = node("ul", undefined, "pd-gantt-details");
      for (const item of items) list.append(node("li", item.text));
      if (collapsible && items.length > 3) content.append(disclosure("호출 " + count.format(items.length) + "건 보기", list));
      else content.append(list);
    } else if (empty) content.append(node("p", empty, "pd-caption"));
    if (note) content.append(node("p", note, "pd-caption"));
    row.append(content);
    return row;
  }

  function renderGantt(project, generated) {
    const gantt = byId("project-gantt");
    const { flow, markers = [], calls } = project;
    const agents = calls?.state === "recorded" ? calls.agents : [];
    const reviewedTasks = new Set(agents.flatMap((agent) => agent.periods.filter((period) => period.reviewer).map(({ task }) => task)));
    const reviewNote = (points, task) => points.some((marker) => marker.kind === "review") && !reviewedTasks.has(task) ? "검토 시간 기록 없음" : "";
    const tasks = flow.map((task) => {
      const { periods, markers } = task.timeline ?? { periods: [], markers: [] };
      const bars = periods.map((period) => {
        const end = Date.parse(period.end ?? period.through ?? generated);
        const endText = period.end ? clock(end) : period.through ? "답변 기록 없음 (" + clock(end) + "까지)" : "기록 중";
        const finish = period.end ? "end" : period.through ? "through" : "open";
        return timelinePeriod(period.state, Date.parse(period.start), end, periodNames[period.state], endText, { name: task.id + " · " + periodNames[period.state], finish });
      });
      return {
        label: task.name === task.id ? task.id : task.id + " " + task.name,
        items: [...bars, ...markers.map((marker) => timelineMarker({ ...marker, task: task.id }))],
        empty: task.timeline ? "시간 기록 없음" : "",
        note: reviewNote(markers, task.id),
      };
    });
    if (markers.length) tasks.push({ label: "프로젝트 공통", items: markers.map(timelineMarker), note: reviewNote(markers, null) });
    const callRows = agents.map((agent) => ({
      label: agent.name,
      items: agent.periods.map((period) => {
        const kind = period.reviewer ? "reviewer" : "call";
        const start = Date.parse(period.start);
        const label = taskLabel(period.task) + " · " + periodNames[kind];
        return timelinePeriod(kind, start, start + period.durationMs, label, undefined, { name: agent.name + " · " + label, finish: "end" });
      }),
      note: agent.totals.durationMs.unknown ? "시간 기록 없음 " + count.format(agent.totals.durationMs.unknown) + "건" : "",
      collapsible: true,
      heading: "h4",
    }));
    let begin = Infinity, finish = -Infinity;
    for (const { items } of [...tasks, ...callRows]) for (const item of items) {
      begin = Math.min(begin, item.start);
      finish = Math.max(finish, item.end);
    }
    const span = Math.max(finish - begin, 1);
    // Leave room for an 8 px point at the narrowest chart width.
    const markerGap = span * 0.06;
    const percentage = (value) => Math.min(100, Math.max(0, (value - begin) / span * 100)) + "%";
    const legend = node("div", undefined, "pd-gantt-legend");
    for (const [kind, text] of Object.entries(periodNames)) {
      const item = node("span", text);
      item.dataset.period = kind;
      legend.append(item);
    }
    for (const [kind, text] of Object.entries(markerNames)) {
      const item = node("span", text + " 표식");
      item.dataset.marker = kind;
      legend.append(item);
    }
    gantt.replaceChildren(legend);
    if (Number.isFinite(begin)) {
      const scale = node("p", "눈금 " + clock(begin) + " → " + clock(finish), "pd-caption");
      scale.append(node("span", " · 현재 " + clock(viewedAt), "pd-gantt-viewed"));
      gantt.append(scale);
    }
    if (!flow.length) gantt.append(node("p", "기록된 태스크 없음", "pd-caption"));
    if (flow.some((task) => !task.timeline)) gantt.append(node("p", "간트 구간은 자료를 갱신하면 표시됩니다", "pd-caption"));
    for (const { label, items, ...options } of tasks) gantt.append(timelineRow(label, items, percentage, markerGap, options));
    gantt.append(node("h3", "에이전트 간트", "pd-gantt-agents"));
    if (!callRows.length) gantt.append(node("p", callStatus(calls), "pd-caption"));
    for (const { label, items, ...options } of callRows) gantt.append(timelineRow(label, items, percentage, markerGap, options));
  }

  function panel(label, rows, empty = "기록 없음") {
    const card = node("article", undefined, "pd-panel");
    card.append(node("h3", label));
    const list = node("ul");
    for (const row of rows) list.append(node("li", row));
    card.append(rows.length ? list : node("p", empty, "pd-caption"));
    return card;
  }

  function disclosure(label, content) {
    const details = node("details");
    details.append(node("summary", label), content);
    return details;
  }

  function dataTable(label, headers, { rowHeaders = false } = {}) {
    const table = node("table", undefined, rowHeaders ? "pd-table pd-row-headers" : "pd-table");
    const headings = table.createTHead().insertRow();
    for (const text of headers) {
      const cell = node("th", text);
      cell.scope = "col";
      headings.append(cell);
    }
    const body = table.createTBody();
    const wrapper = node("div", undefined, "pd-table-wrap");
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    wrapper.setAttribute("aria-label", label);
    wrapper.append(table);
    return {
      table, wrapper,
      show(rows, empty = "기록 없음") {
        body.replaceChildren();
        if (!rows.length) {
          const cell = body.insertRow().insertCell();
          cell.colSpan = headers.length;
          cell.textContent = empty;
        }
        for (const [first, ...values] of rows) {
          const row = body.insertRow();
          const cell = node(rowHeaders ? "th" : "td");
          cell.append(first);
          if (rowHeaders) cell.scope = "row";
          row.append(cell);
          for (const value of values) row.insertCell().append(value);
        }
      },
    };
  }

  function reviewPanel(project) {
    const { id, flow, metrics } = project;
    const gates = new Map((metrics.gates ?? []).map((entry) => [entry.task ?? id, entry]));
    const reviews = new Map(metrics.reviews.map((entry) => [entry.task, entry]));
    const ids = new Set([id, ...flow.map((task) => task.id), ...gates.keys(), ...reviews.keys()]);
    const rows = [...ids].flatMap((key) => {
      const gate = gates.get(key);
      const review = reviews.get(key);
      if (!gate && !review) return [];
      return [[key === id ? "프로젝트 공통" : key, gate ? count.format(gate.passed) + " / " + count.format(gate.total) : "—",
        ...["blocking", "shouldFix", "testerFailures"].map((grade) => review ? count.format(review[grade]) : "—")]];
    });
    const card = node("article", undefined, "pd-panel pd-wide");
    const { wrapper, show } = dataTable("게이트·리뷰 내역", ["태스크", "게이트 통과 / 전체", "blocking", "should_fix", "테스터 실패"], { rowHeaders: true });
    show(rows);
    card.append(node("h3", "게이트·리뷰"), wrapper);
    return card;
  }

  function amountText({ known, unknown }, unit) {
    const measured = known === null ? "" : count.format(known) + unit;
    const unmeasured = unknown ? "미확인 " + count.format(unknown) + "건" : "";
    return [measured, unmeasured].filter(Boolean).join(" · ");
  }

  function callCell(totals) {
    if (!totals) return "—";
    const cell = node("div", undefined, "pd-call-cell");
    cell.append(node("strong", count.format(totals.attempts) + "회"),
      node("span", "시간 " + amountText(totals.durationMs, "ms")),
      node("span", "총 토큰 " + amountText(totals.totalTokens, "")));
    return cell;
  }

  function callsPanel(project, generated) {
    const card = node("article", undefined, "pd-panel pd-wide");
    card.append(node("h3", "에이전트 × 태스크"));
    if (project.calls?.state !== "recorded" || !project.calls.agents.length) {
      card.append(node("p", callStatus(project.calls), "pd-caption"));
      return card;
    }
    const agents = project.calls.agents;
    const tasks = [...new Set([...project.flow.map((task) => task.id), ...agents.flatMap((agent) => agent.tasks.map(({ task }) => task))])].filter(Boolean).sort();
    tasks.push(null);
    const { table, wrapper, show } = dataTable("에이전트별 태스크 호출 집계", ["에이전트", ...tasks.map(taskLabel), "합계"], { rowHeaders: true });
    const caption = table.createCaption();
    const time = node("time", "호출 토큰 자료 기준 " + timestamp(generated));
    time.dateTime = generated;
    const unmeasuredTokens = agents.reduce((sum, agent) => sum + agent.totals.totalTokens.unknown, 0);
    caption.append("호출 시간은 각 호출에 기록된 소요 시간의 합입니다. ", time);
    if (unmeasuredTokens) time.after(node("span", "총 토큰 미확인 " + count.format(unmeasuredTokens) + "건"));
    show(agents.map((agent) => {
      const byTask = new Map(agent.tasks.map(({ task, totals }) => [task, totals]));
      return [agent.name, ...tasks.map((task) => callCell(byTask.get(task))), callCell(agent.totals)];
    }));
    card.append(wrapper);
    return card;
  }

  function activityRows(events) {
    return events.toReversed().flatMap((event) => {
      const base = { at: event.ts, task: event.t ?? "프로젝트 공통", actor: event.role?.name ?? event.by };
      if (event.type === "note") return [{ ...base, kind: "메모", text: event.msg }];
      if (event.type !== "gate") return [];
      const categories = Object.entries(event.data ?? {}).filter(([key, value]) => key.startsWith("notice_") && value > 0);
      const rows = categories.map(([key, value]) => ({ ...base, kind: "알림 · " + key.slice("notice_".length), text: count.format(value) + "건" }));
      const uncategorized = (event.data?.notices ?? 0) - categories.reduce((sum, [, value]) => sum + value, 0);
      if (uncategorized > 0) rows.push({ ...base, kind: "알림 · 분류 기록 없음", text: count.format(uncategorized) + "건" });
      return rows;
    });
  }

  function activityFilter(label, values) {
    const select = node("select");
    const field = node("label", label);
    field.append(select);
    const all = node("option", "전체");
    all.value = "";
    select.append(all);
    for (const value of [...new Set(values)].sort()) select.append(node("option", value));
    return { field, select };
  }

  function activityPanel(events) {
    const rows = activityRows(events);
    const card = node("article", undefined, "pd-panel pd-wide");
    const filters = node("div", undefined, "pd-activity-filters");
    const task = activityFilter("태스크", rows.map((row) => row.task));
    const kind = activityFilter("종류", rows.map((row) => row.kind));
    filters.append(task.field, kind.field);
    const { wrapper, show } = dataTable("에이전트 메모와 알림 내역", ["시각", "태스크", "누가", "종류", "내용"]);
    const update = () => {
      const matching = rows.filter((row) => (!task.select.value || row.task === task.select.value) && (!kind.select.value || row.kind === kind.select.value));
      show(matching.map(({ at, task, actor, kind, text }) => {
        const body = node("p", text, "pd-activity-text");
        const symbols = Array.from(text);
        const time = node("time", timestamp(at));
        time.dateTime = at;
        return [time, task, actor, kind, symbols.length > 100 ? disclosure(symbols.slice(0, 80).join("") + "…", body) : body];
      }), rows.length ? "선택한 조건에 맞는 기록 없음" : "기록 없음");
    };
    task.select.addEventListener("change", update);
    kind.select.addEventListener("change", update);
    update();
    card.append(node("h3", "에이전트 메모·알림"), filters, wrapper);
    return card;
  }

  function renderTokens(tokens) {
    const lines = [];
    if (tokens) {
      for (const role of tokens.roles) {
        for (const item of role.outputTokens) {
          if (item.output === null) continue;
          lines.push(role.name + " · " + item.tool + " " + count.format(item.output));
        }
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

  function renderAnalysis(project, generated) {
    const time = project.metrics.project;
    const components = panel("시간 구성", [
      "작업 경과 " + minutes(time.workMs),
      "질문 대기 " + minutes(time.questionWaitMs),
      "미응답 추가 가능 대기 " + minutes(time.pendingQuestionWaitMs),
      "병합 승인 대기 " + minutes(time.mergeWaitMs),
    ]);
    byId("project-analysis").replaceChildren(callsPanel(project, generated), components, renderTokens(project.tokens), reviewPanel(project), activityPanel(project.events));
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
    renderGantt(project, generated);
    renderAnalysis(project, generated);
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
    hideTimelineCard();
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
