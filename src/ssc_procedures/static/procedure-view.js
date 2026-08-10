const procedureId = decodeURIComponent(location.pathname.split("/").filter(Boolean).at(-1));
const title = document.querySelector("#view-title");
const description = document.querySelector("#view-description");
const idLabel = document.querySelector("#view-id");
const versionSelect = document.querySelector("#version-select");
const versionLabel = document.querySelector("#view-version-label");
const runModal = document.querySelector("#run-procedure-modal");
const runButton = document.querySelector("#run-procedure");
const runForm = document.querySelector("#run-procedure-form");
const runIdInput = document.querySelector("#new-run-id");
const runIdError = document.querySelector("#run-id-error");
const editProcedureLink = document.querySelector("#edit-procedure-link");

const procedures = {
  "install-foobar-update": {
    title: "Install Foobar update",
    description: "Safely install the approved Foobar desktop update on an operations workstation.",
    versions: ["1.2.0", "1.1.0", "1.0.0"],
  },
  "reboot-computer": {
    title: "Reboot computer",
    description: "Safely restart an operations workstation and confirm that it returns to service.",
    versions: ["2.3.4", "2.3.0", "2.2.1", "2.0.0", "1.0.0"],
  },
  "validate-baz": {
    title: "Validate Baz",
    description: "Perform the standard Baz validation sequence and record the verification result.",
    versions: ["3.0.12", "3.0.5", "2.8.0", "1.4.2", "0.1.0"],
  },
  "collect-environment-readings": {
    title: "Collect environment readings",
    description: "Collect and record environmental sensor readings from a designated location.",
    versions: ["0.8.0 (draft)", "0.7.2", "0.5.0", "0.2.0"],
  },
  "archive-system-logs": {
    title: "Archive system logs",
    description: "Collect, verify, and archive system logs for later analysis.",
    versions: ["1.4.2", "1.3.0", "1.0.0"],
  },
};

function titleFromId(id) {
  return id.split("-").filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
}

const procedure = procedures[procedureId] || {
  title: titleFromId(procedureId),
  description: "No description has been provided for this procedure.",
  versions: ["0.1.0 (draft)"],
};

title.textContent = procedure.title;
description.textContent = procedure.description;
idLabel.textContent = procedureId;
editProcedureLink.href = `/procedures/edit/${encodeURIComponent(procedureId)}`;
document.title = `${procedure.title} · SSC Procedures`;

procedure.versions.forEach((version, index) => {
  const option = document.createElement("option");
  option.value = version;
  option.textContent = index === 0 ? `${version} — latest` : version;
  versionSelect.append(option);
});

const requestedVersion = new URLSearchParams(location.search).get("version");
if (requestedVersion && procedure.versions.includes(requestedVersion)) versionSelect.value = requestedVersion;

function updateVersion() {
  versionLabel.textContent = `Version ${versionSelect.value}`;
  const url = new URL(location.href);
  url.searchParams.set("version", versionSelect.value);
  history.replaceState({}, "", url);
}

versionSelect.addEventListener("change", updateVersion);
updateVersion();

function openRunModal() {
  runModal.hidden = false;
  document.body.classList.add("modal-open");
  runIdInput.value = "";
  runIdError.textContent = "";
  runIdInput.removeAttribute("aria-invalid");
  runIdInput.focus();
}

function closeRunModal() {
  runModal.hidden = true;
  document.body.classList.remove("modal-open");
  runButton.focus();
}

runButton.addEventListener("click", openRunModal);
runModal.querySelector(".modal-close").addEventListener("click", closeRunModal);
runModal.querySelector(".modal-cancel").addEventListener("click", closeRunModal);
runModal.addEventListener("click", (event) => {
  if (event.target === runModal) closeRunModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !runModal.hidden) closeRunModal();
});
runForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const runId = runIdInput.value.trim();
  if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(runId)) {
    runIdInput.setAttribute("aria-invalid", "true");
    runIdError.textContent = "Enter a valid run ID such as ops-2026-0815.";
    runIdInput.focus();
    return;
  }
  location.href = `/runs/execute/${encodeURIComponent(procedureId)}/${encodeURIComponent(runId)}`;
});
