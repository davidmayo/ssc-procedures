const segments = location.pathname.split("/").filter(Boolean).map(decodeURIComponent);
const runMode = segments[1] === "view" ? "view" : "execute";
const procedureId = segments[2] || "install-foobar-update";
const runId = segments[3] || "ops-2026-0814";
const isViewing = runMode === "view";
const completedRunIds = new Set(["ops-2026-0808", "lab-2026-0437", "ops-2026-0794"]);
const isCompletedRun = completedRunIds.has(runId.toLowerCase());

const procedureNames = {
  "install-foobar-update": "Install Foobar update",
  "reboot-computer": "Reboot computer",
  "validate-baz": "Validate Baz",
  "collect-environment-readings": "Collect environment readings",
  "archive-system-logs": "Archive system logs",
};

function titleFromId(id) {
  return id.split("-").filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
}

const procedureTitle = procedureNames[procedureId] || titleFromId(procedureId);
document.querySelectorAll("[data-procedure-title]").forEach((element) => {
  element.textContent = procedureTitle;
});
document.querySelectorAll("[data-run-id]").forEach((element) => {
  element.textContent = runId;
});
document.querySelector("#run-kicker").textContent = `ACTIVE AS-RUN · ${runId}`;
document.title = `${runId} · ${procedureTitle} · SSC Procedures`;
document.querySelector("#selected-run-link").href = `/runs/view/${encodeURIComponent(procedureId)}/${encodeURIComponent(runId)}`;

const stream = document.querySelector(".execution-stream");
const activityFeed = document.querySelector("#activity-feed");
const progressCount = document.querySelector("#progress-count");
const progressDetail = document.querySelector("#progress-detail");
const progressBar = document.querySelector("#progress-bar");
const sidebarProgress = document.querySelector(".run-item.selected b");
const queuedCount = document.querySelector("#queued-count");
const endModal = document.querySelector("#end-run-modal");
let queuedChanges = Number(queuedCount.textContent);
let runEnded = false;

function timeNow(includeSeconds = false) {
  return new Intl.DateTimeFormat([], {
    hour: "2-digit",
    minute: "2-digit",
    ...(includeSeconds ? { second: "2-digit" } : {}),
    hour12: false,
  }).format(new Date());
}

function stepName(card) {
  return card.querySelector(".step-heading span").textContent.split(" · ")[0];
}

function queueChange() {
  if (isViewing) return;
  queuedChanges += 1;
  queuedCount.textContent = queuedChanges;
  const railCount = document.querySelector(".sync-state.offline small");
  if (railCount) railCount.textContent = `${queuedChanges} changes queued`;
}

function updateProgress() {
  const cards = [...stream.querySelectorAll(".execution-step")];
  const complete = cards.filter((card) => card.classList.contains("done")).length;
  const total = cards.length;
  const percent = total ? Math.round((complete / total) * 100) : 0;
  const remaining = Math.max(total - complete, 0);
  progressCount.textContent = `${complete} of ${total} steps complete`;
  progressDetail.textContent = runEnded
    ? `${percent}% · Run ended`
    : `${percent}% · About ${remaining} min remaining`;
  progressBar.style.width = `${percent}%`;
  sidebarProgress.textContent = `${complete}/${total}`;
}

function addActivity(title, tone = "green", detail = "David Mayo") {
  const entry = document.createElement("div");
  entry.className = "activity-entry just-added";
  entry.innerHTML = `<span class="timeline-dot ${tone}"></span><div><strong></strong><p></p><small>Queued for sync</small></div>`;
  entry.querySelector("strong").textContent = title;
  entry.querySelector("p").textContent = `${detail} · ${timeNow()}`;
  activityFeed.prepend(entry);
}

function actionButtons() {
  const actions = document.createElement("div");
  actions.className = "active-actions";
  actions.innerHTML = `
    <button class="btn success complete-step" type="button">✓ Mark complete</button>
    <button class="btn ghost add-annotation" type="button">＋ Add annotation</button>`;
  return actions;
}

function startStep(card) {
  if (isViewing || runEnded || !card.classList.contains("pending")) return;
  card.classList.remove("pending");
  card.classList.add("active-step");
  const control = card.querySelector(".status-control");
  control.classList.add("active-ring");
  control.removeAttribute("role");
  control.removeAttribute("tabindex");
  control.innerHTML = "<span></span>";
  const heading = card.querySelector(".step-heading");
  heading.querySelector("div > span").textContent = `${stepName(card)} · IN PROGRESS`;
  let time = heading.querySelector("time");
  if (!time) {
    time = document.createElement("time");
    heading.append(time);
  }
  time.textContent = `Started ${timeNow()}`;
  card.querySelector(".execution-body").append(actionButtons());
  card.querySelectorAll(".operator-input").forEach((input) => {
    input.disabled = false;
  });
  addActivity(`${stepName(card)} started`, "blue");
  queueChange();
}

function completionLine() {
  const line = document.createElement("div");
  line.className = "event-line just-added";
  line.innerHTML = `<span class="mini-avatar">DM</span><span>Completed by <strong>David Mayo</strong></span><span class="signed-time"></span><span class="signature">✓ Verified</span>`;
  line.querySelector(".signed-time").textContent = `Signed ${timeNow(true)}`;
  return line;
}

function completeStep(card) {
  if (isViewing || runEnded || !card.classList.contains("active-step")) return;
  const missingInput = [...card.querySelectorAll(".operator-input[required]")]
    .find((input) => !input.value.trim());
  if (missingInput) {
    missingInput.setAttribute("aria-invalid", "true");
    missingInput.focus();
    return;
  }
  const cards = [...stream.querySelectorAll(".execution-step")];
  const currentIndex = cards.indexOf(card);
  const nextPending = cards.slice(currentIndex + 1).find((candidate) => candidate.classList.contains("pending"));
  card.classList.remove("active-step");
  card.classList.add("done");
  const control = card.querySelector(".status-control");
  control.className = "status-control";
  control.textContent = "✓";
  card.querySelector(".step-heading div > span").textContent = stepName(card);
  const time = card.querySelector(".step-heading time");
  if (time) time.textContent = timeNow();
  card.querySelector(".annotation-editor")?.remove();
  card.querySelector(".active-actions")?.remove();
  card.querySelectorAll(".operator-input").forEach((input) => {
    input.disabled = true;
    input.removeAttribute("aria-invalid");
    const confirmation = document.createElement("small");
    confirmation.className = "recorded-confirmation";
    confirmation.textContent = `✓ Recorded and signed at ${timeNow(true)}`;
    input.parentElement.append(confirmation);
  });
  card.querySelector(".execution-body").append(completionLine());
  addActivity(`${stepName(card)} completed`);
  queueChange();
  updateProgress();
  if (nextPending) {
    startStep(nextPending);
    nextPending.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function openAnnotationEditor(card) {
  if (isViewing || runEnded) return;
  const existing = card.querySelector(".annotation-editor");
  if (existing) {
    existing.querySelector("textarea").focus();
    return;
  }
  const editor = document.createElement("div");
  editor.className = "annotation-editor just-added";
  editor.innerHTML = `
    <label><span>Annotation</span><textarea placeholder="Describe a deviation, observation, or decision…"></textarea></label>
    <div class="annotation-editor-row">
      <label class="annotation-kind"><span>Type</span><select><option>Note</option><option>Red line</option></select></label>
      <label class="annotation-file"><span>Attach file</span><input type="file"></label>
    </div>
    <div class="annotation-editor-actions"><button class="btn ghost small cancel-annotation" type="button">Cancel</button><button class="btn primary small save-annotation" type="button">Save annotation</button></div>`;
  card.querySelector(".active-actions").before(editor);
  editor.querySelector(".cancel-annotation").addEventListener("click", () => editor.remove());
  editor.querySelector(".save-annotation").addEventListener("click", () => saveAnnotation(card, editor));
  editor.querySelector("textarea").focus();
}

function saveAnnotation(card, editor) {
  const textarea = editor.querySelector("textarea");
  const message = textarea.value.trim();
  if (!message) {
    textarea.setAttribute("aria-invalid", "true");
    textarea.focus();
    return;
  }
  const kind = editor.querySelector("select").value;
  const file = editor.querySelector("input[type=file]").files[0];
  const annotation = document.createElement("div");
  annotation.className = `annotation just-added${kind === "Red line" ? " redline-annotation" : " note-annotation"}`;
  annotation.innerHTML = `<div class="annotation-head"><span class="avatar blue">DM</span><strong>David Mayo</strong><time></time><span class="redline"></span></div><p></p>`;
  annotation.querySelector("time").textContent = `${timeNow()} · Signed`;
  annotation.querySelector(".redline").textContent = kind.toUpperCase();
  annotation.querySelector("p").textContent = message;
  if (file) {
    const attachment = document.createElement("div");
    attachment.className = "attachment";
    attachment.innerHTML = `<span class="attachment-thumb">▧</span><div><strong></strong><small>Attached offline</small></div><span>↗</span>`;
    attachment.querySelector("strong").textContent = file.name;
    annotation.append(attachment);
  }
  editor.replaceWith(annotation);
  card.classList.add("annotated");
  addActivity(`Annotation added to ${stepName(card)}`, kind === "Red line" ? "amber" : "blue");
  queueChange();
}

function startTimer(chip) {
  if (chip.dataset.running === "true" || isViewing || runEnded) return;
  chip.dataset.running = "true";
  let remaining = 30;
  chip.textContent = "◷ 00:30";
  const interval = window.setInterval(() => {
    remaining -= 1;
    chip.textContent = `◷ 00:${String(remaining).padStart(2, "0")}`;
    if (remaining <= 0) {
      window.clearInterval(interval);
      chip.textContent = "✓ Timer complete";
      chip.classList.add("timer-complete");
      addActivity("30 second timer completed");
    }
  }, 1000);
}

if (!isViewing) {
  stream.querySelectorAll(".pending .status-control").forEach((control) => {
    control.setAttribute("role", "button");
    control.setAttribute("tabindex", "0");
    control.setAttribute("aria-label", "Start step");
  });
}

stream.addEventListener("click", (event) => {
  const card = event.target.closest(".execution-step");
  if (!card) return;
  if (event.target.closest(".complete-step")) completeStep(card);
  else if (event.target.closest(".add-annotation")) openAnnotationEditor(card);
  else if (event.target.closest(".pending .status-control")) startStep(card);
  else if (event.target.closest(".timer-chip")) startTimer(event.target.closest(".timer-chip"));
});
stream.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches(".pending .status-control")) {
    event.preventDefault();
    startStep(event.target.closest(".execution-step"));
  }
});

document.querySelector("#print-run").addEventListener("click", () => window.print());
document.querySelector("#close-activity").addEventListener("click", () => {
  document.querySelector(".activity-panel").remove();
  document.querySelector(".executor-layout").classList.add("activity-closed");
});

function openEndModal() {
  endModal.hidden = false;
  document.body.classList.add("modal-open");
  endModal.querySelector("#confirm-end-run").focus();
}
function closeEndModal() {
  endModal.hidden = true;
  document.body.classList.remove("modal-open");
  document.querySelector("#end-run").focus();
}
document.querySelector("#end-run").addEventListener("click", openEndModal);
endModal.querySelector(".modal-close").addEventListener("click", closeEndModal);
endModal.querySelector(".modal-cancel").addEventListener("click", closeEndModal);
endModal.addEventListener("click", (event) => {
  if (event.target === endModal) closeEndModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !endModal.hidden) closeEndModal();
});
document.querySelector("#confirm-end-run").addEventListener("click", () => {
  runEnded = true;
  closeEndModal();
  const button = document.querySelector("#end-run");
  button.textContent = "Run ended";
  button.disabled = true;
  document.querySelector("#run-kicker").textContent = `ENDED AS-RUN · ${runId}`;
  stream.classList.add("run-ended");
  addActivity("As-run ended", "amber");
  queueChange();
  updateProgress();
});

document.querySelector(".invite").addEventListener("click", (event) => {
  if (isViewing || event.currentTarget.dataset.added) return;
  const avatar = document.createElement("span");
  avatar.className = "avatar green overlap just-added";
  avatar.textContent = "JR";
  event.currentTarget.before(avatar);
  event.currentTarget.textContent = "3 operators";
  event.currentTarget.dataset.added = "true";
  addActivity("Jordan Reed joined the run", "blue", "Jordan Reed");
});

function configureMode() {
  const modeBadge = document.querySelector("#run-mode-badge");
  const breadcrumbMode = document.querySelector("#run-breadcrumb-mode");
  const offlineBadge = document.querySelector(".offline-badge");
  const endButton = document.querySelector("#end-run");
  const resumeButton = document.querySelector("#resume-run");

  if (!isViewing) {
    modeBadge.textContent = "Actively executing";
    modeBadge.className = "run-mode-badge executing";
    breadcrumbMode.textContent = "Execute run";
    document.querySelector("#run-kicker").textContent = `ACTIVELY EXECUTING · ${runId}`;
    return;
  }

  document.body.classList.add("view-run-mode");
  breadcrumbMode.textContent = "View run";
  offlineBadge.hidden = true;
  endButton.hidden = true;
  document.querySelector(".sync-state.offline").hidden = true;
  document.querySelector(".invite").hidden = true;
  modeBadge.className = `run-mode-badge ${isCompletedRun ? "completed" : "viewing"}`;
  modeBadge.textContent = isCompletedRun ? "Completed · Read only" : "Viewing · Read only";
  document.querySelector("#run-kicker").textContent = `${isCompletedRun ? "COMPLETED" : "VIEWING"} AS-RUN · ${runId}`;

  if (!isCompletedRun) {
    resumeButton.hidden = false;
    resumeButton.href = `/runs/execute/${encodeURIComponent(procedureId)}/${encodeURIComponent(runId)}`;
  }
  stream.querySelectorAll(".active-actions, .annotation-editor").forEach((control) => control.remove());
  stream.querySelectorAll(".status-control").forEach((control) => {
    control.removeAttribute("role");
    control.removeAttribute("tabindex");
    control.removeAttribute("aria-label");
    control.setAttribute("aria-hidden", "true");
  });
  stream.querySelectorAll(".timer-chip").forEach((timer) => {
    timer.classList.add("readonly-timer");
    timer.removeAttribute("tabindex");
  });
  stream.querySelectorAll(".operator-input").forEach((input) => {
    const value = document.createElement("div");
    value.className = `readonly-recorded-value${input.value ? "" : " empty"}`;
    value.textContent = input.value || "Not yet recorded";
    input.replaceWith(value);
  });
}

function configureCompletedRun() {
  if (!isCompletedRun) return;
  stream.querySelectorAll(".execution-step").forEach((card) => {
    card.classList.remove("pending", "active-step");
    card.classList.add("done");
    const control = card.querySelector(".status-control");
    control.className = "status-control";
    control.textContent = "✓";
    const label = card.querySelector(".step-heading div > span");
    label.textContent = stepName(card);
    card.querySelector(".active-actions")?.remove();
    card.querySelectorAll(".operator-input").forEach((input) => {
      if (!input.value) input.value = "4.12.0";
      input.disabled = true;
    });
  });
}

configureMode();
configureCompletedRun();
updateProgress();
