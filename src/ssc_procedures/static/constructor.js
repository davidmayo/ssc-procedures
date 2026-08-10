const addButton = document.querySelector("#add-step");
const stepSummary = document.querySelector("#step-summary");
const procedureTitle = document.querySelector("#procedure-title");
const procedureDescription = document.querySelector("#procedure-description");
const procedureSummary = document.querySelector("#procedure-interface-summary");
const procedureEditorHost = document.querySelector("#procedure-editor-host");
const editProcedureButton = document.querySelector("#edit-procedure");
const procedureId = decodeURIComponent(location.pathname.split("/").filter(Boolean).at(-1) || "install-foobar-update");

let procedureDefinition = {
  title: procedureTitle.textContent,
  description: procedureDescription.textContent,
  parameters: [],
  outputs: [],
};

if (procedureId !== "install-foobar-update") {
  const suggestedTitle = procedureId
    .split("-")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
  procedureDefinition.title = suggestedTitle || "New procedure";
  procedureDefinition.description = "Add a description for this procedure.";
  procedureTitle.textContent = procedureDefinition.title;
  procedureDescription.textContent = procedureDefinition.description;
}

const processes = [
  {
    id: "validate-baz",
    name: "Validate Baz",
    versions: "0.1.0 → 3.0.12",
    parameters: [
      { name: "artifact_name", label: "Artifact name", placeholder: "e.g. baz-release-24" },
      { name: "strict_mode", label: "Strict mode", kind: "boolean" },
    ],
  },
  {
    id: "reboot-computer",
    name: "Reboot Computer",
    versions: "1.0.0 → 2.3.4",
    parameters: [
      { name: "computer_name", label: "Computer name", placeholder: "e.g. ops-01" },
    ],
  },
  {
    id: "collect-environment",
    name: "Collect Environment Readings",
    versions: "0.2.0 → 1.7.1",
    parameters: [
      { name: "location", label: "Location", placeholder: "e.g. north laboratory" },
      { name: "sensor_group", label: "Sensor group", placeholder: "e.g. ambient" },
      { name: "sample_count", label: "Sample count", placeholder: "e.g. 3" },
    ],
  },
  {
    id: "archive-logs",
    name: "Archive System Logs",
    versions: "1.0.0 → 1.4.2",
    parameters: [],
  },
];

function appendDefinitionRow(container, definition = {}, kind = "parameter") {
  const row = makeElement("div", "definition-row just-added");
  const isParameter = kind === "parameter";
  row.innerHTML = `
    <label><span>${isParameter ? "PARAMETER NAME" : "OUTPUT NAME"}</span><input class="definition-name" type="text" placeholder="${isParameter ? "e.g. workstation_name" : "e.g. installed_version"}"></label>
    <label><span>VALUE TYPE</span><select class="definition-type"><option>Text</option><option>Number</option><option>Yes / No</option><option>Date and time</option><option>File attachment</option></select></label>
    ${isParameter ? '<label><span>DEFAULT VALUE</span><input class="definition-default" type="text" placeholder="Optional"></label>' : '<label><span>DESCRIPTION</span><input class="definition-output-description" type="text" placeholder="What this process returns"></label>'}
    <label class="required-toggle"><input class="definition-required" type="checkbox" checked><span>Required</span></label>
    <button class="remove-definition" type="button" aria-label="Remove definition">×</button>`;
  row.querySelector(".definition-name").value = definition.name || "";
  row.querySelector(".definition-type").value = definition.type || "Text";
  row.querySelector(".definition-required").checked = definition.required !== false;
  if (isParameter) row.querySelector(".definition-default").value = definition.defaultValue || "";
  else row.querySelector(".definition-output-description").value = definition.description || "";
  row.querySelector(".remove-definition").addEventListener("click", () => row.remove());
  container.append(row);
  if (!definition.name) row.querySelector(".definition-name").focus();
}

function readDefinitions(container, kind) {
  return [...container.querySelectorAll(".definition-row")]
    .map((row) => ({
      name: row.querySelector(".definition-name").value.trim(),
      type: row.querySelector(".definition-type").value,
      required: row.querySelector(".definition-required").checked,
      ...(kind === "parameter"
        ? { defaultValue: row.querySelector(".definition-default").value.trim() }
        : { description: row.querySelector(".definition-output-description").value.trim() }),
    }))
    .filter((item) => item.name);
}

function renderProcedureSummary() {
  procedureSummary.replaceChildren();
  if (!procedureDefinition.parameters.length && !procedureDefinition.outputs.length) return;

  const parameterGroup = makeElement("div", "interface-summary-group");
  if (procedureDefinition.parameters.length) {
    parameterGroup.append(makeElement("strong", "", "Parameters"));
    procedureDefinition.parameters.forEach((parameter) => {
      parameterGroup.append(makeElement("span", "", `${parameter.name}: ${parameter.type}`));
    });
    procedureSummary.append(parameterGroup);
  }

  if (procedureDefinition.outputs.length) {
    const outputGroup = makeElement("div", "interface-summary-group outputs");
    outputGroup.append(makeElement("strong", "", "Outputs"));
    procedureDefinition.outputs.forEach((output) => {
      outputGroup.append(makeElement("span", "", `${output.name}: ${output.type}`));
    });
    procedureSummary.append(outputGroup);
  }
}

function closeProcedureEditor() {
  procedureEditorHost.replaceChildren();
  editProcedureButton.disabled = false;
  editProcedureButton.focus();
}

function saveProcedure(editor) {
  const titleInput = editor.querySelector(".procedure-title-input");
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.setAttribute("aria-invalid", "true");
    titleInput.focus();
    return;
  }

  procedureDefinition = {
    title,
    description: editor.querySelector(".procedure-description-input").value.trim(),
    parameters: readDefinitions(editor.querySelector(".procedure-parameters"), "parameter"),
    outputs: readDefinitions(editor.querySelector(".procedure-outputs"), "output"),
  };
  procedureTitle.textContent = procedureDefinition.title;
  procedureDescription.textContent = procedureDefinition.description || "No description provided.";
  document.title = `${procedureDefinition.title} · SSC Procedures`;
  renderProcedureSummary();
  closeProcedureEditor();
}

function openProcedureEditor() {
  if (procedureEditorHost.children.length) return;
  closeCardMenus();
  editProcedureButton.disabled = true;
  const editor = makeElement("div", "procedure-editor just-added");
  editor.innerHTML = `
    <div class="procedure-editor-heading"><div><h2>Define this procedure</h2></div><small>Changes remain local to this mockup.</small></div>
    <div class="procedure-core-fields">
      <label class="editor-field procedure-id-field"><span>ID</span><input class="procedure-id-input" type="text" readonly aria-readonly="true"></label>
      <label class="editor-field"><span>TITLE</span><input class="procedure-title-input" type="text" maxlength="120"></label>
      <label class="editor-field"><span>DESCRIPTION</span><textarea class="procedure-description-input" maxlength="1000" placeholder="Describe when and why this procedure is used."></textarea></label>
    </div>
    <div class="procedure-definition-section">
      <div class="definition-heading"><div><strong>Parameters</strong><small>Inputs supplied when another process invokes this procedure.</small></div><button class="add-definition add-parameter" type="button">＋ Add parameter</button></div>
      <div class="definition-list procedure-parameters"></div>
    </div>
    <div class="procedure-definition-section">
      <div class="definition-heading"><div><strong>Outputs</strong><small>Named values produced and returned by this procedure.</small></div><button class="add-definition add-output" type="button">＋ Add output</button></div>
      <div class="definition-list procedure-outputs"></div>
    </div>
    <div class="editor-actions procedure-editor-actions"><span class="editor-hint">Esc to cancel</span><button class="btn ghost cancel-procedure" type="button">Cancel</button><button class="btn primary save-procedure" type="button">Save details</button></div>`;
  procedureEditorHost.append(editor);
  editor.querySelector(".procedure-id-input").value = procedureId;
  editor.querySelector(".procedure-title-input").value = procedureDefinition.title;
  editor.querySelector(".procedure-description-input").value = procedureDefinition.description;
  const parameterList = editor.querySelector(".procedure-parameters");
  const outputList = editor.querySelector(".procedure-outputs");
  procedureDefinition.parameters.forEach((item) => appendDefinitionRow(parameterList, item, "parameter"));
  procedureDefinition.outputs.forEach((item) => appendDefinitionRow(outputList, item, "output"));
  editor.querySelector(".add-parameter").addEventListener("click", () => appendDefinitionRow(parameterList, {}, "parameter"));
  editor.querySelector(".add-output").addEventListener("click", () => appendDefinitionRow(outputList, {}, "output"));
  editor.querySelector(".cancel-procedure").addEventListener("click", closeProcedureEditor);
  editor.querySelector(".save-procedure").addEventListener("click", () => saveProcedure(editor));
  editor.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeProcedureEditor();
  });
  editor.querySelector(".procedure-title-input").focus();
  editor.scrollIntoView({ behavior: "smooth", block: "start" });
}

function updateSummary() {
  const cards = [...document.querySelectorAll(".steps-column > .step-card")];
  const count = cards.length;
  const processCount = cards.filter((card) => card.classList.contains("linked")).length;
  const processLabel = processCount === 1 ? "process" : "processes";
  if (stepSummary) stepSummary.textContent = `${count} steps · ${processCount} ${processLabel} · ~${count + 4} min`;
}

function renumberSteps() {
  [...document.querySelectorAll(".steps-column > .step-card")].forEach((card, index) => {
    const number = card.querySelector(".step-number");
    if (card.classList.contains("linked")) {
      number.textContent = "↳";
      number.classList.add("link-number");
    } else {
      number.textContent = index + 1;
      number.classList.remove("link-number");
    }
  });
}

function closeEditor(card) {
  card.remove();
  addButton.disabled = false;
  addButton.focus();
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function appendRecordPrompt(container) {
  const promptNumber = container.children.length + 1;
  const row = makeElement("div", "record-prompt-row just-added");
  row.innerHTML = `
    <div class="record-prompt-heading">
      <span>RECORD PROMPT ${promptNumber}</span>
      <button class="remove-record" type="button" aria-label="Remove record prompt">×</button>
    </div>
    <div class="record-prompt-fields">
      <label class="wide-field"><span>Prompt shown to operator</span><input class="record-label" type="text" placeholder="e.g. Record the installed version"></label>
      <label><span>Response type</span><select class="record-type"><option>Text</option><option>Number</option><option>Yes / No</option><option>Date and time</option><option>File attachment</option></select></label>
      <label class="required-toggle"><input class="record-required" type="checkbox" checked><span>Required</span></label>
    </div>`;
  container.append(row);
  row.querySelector(".remove-record").addEventListener("click", () => {
    row.remove();
    [...container.children].forEach((item, index) => {
      item.querySelector(".record-prompt-heading span").textContent = `RECORD PROMPT ${index + 1}`;
    });
  });
  row.querySelector(".record-label").focus();
}

function renderStepFields(fields) {
  fields.innerHTML = `
    <label class="editor-field">
      <span>INSTRUCTIONS</span>
      <textarea class="instructions-input" maxlength="2000" placeholder="Enter the step title on the first line.&#10;&#10;Use the remaining lines for details, cautions, or acceptance criteria."></textarea>
      <small>The first line becomes the step title.</small>
    </label>
    <div class="record-section">
      <div class="record-section-heading">
        <div><strong>Recorded values</strong><small>Ask the operator to capture structured information at this step.</small></div>
        <button class="add-record-prompt" type="button"><span>＋</span> Add record prompt</button>
      </div>
      <div class="record-prompts"></div>
    </div>`;
  fields.querySelector(".add-record-prompt").addEventListener("click", () => {
    appendRecordPrompt(fields.querySelector(".record-prompts"));
  });
  fields.querySelector(".instructions-input").focus();
}

function renderParameters(fields, processId) {
  const process = processes.find((item) => item.id === processId);
  const container = fields.querySelector(".parameter-fields");
  container.replaceChildren();

  if (!process) {
    container.append(makeElement("p", "parameter-empty", "Choose a process to configure its parameters."));
    return;
  }

  if (process.parameters.length === 0) {
    container.append(makeElement("p", "parameter-empty parameter-success", "This process has no parameters."));
    return;
  }

  const heading = makeElement("div", "parameters-heading");
  heading.append(
    makeElement("strong", "", "Parameters"),
    makeElement("small", "", `${process.parameters.length} values required by ${process.name}`),
  );
  container.append(heading);

  process.parameters.forEach((parameter) => {
    const label = makeElement("label", "parameter-field");
    const labelText = makeElement("span", "", parameter.label);
    const key = makeElement("code", "", parameter.name);
    labelText.append(key);
    label.append(labelText);

    if (parameter.kind === "boolean") {
      const select = document.createElement("select");
      select.dataset.parameter = parameter.name;
      select.innerHTML = '<option value="true">True</option><option value="false">False</option>';
      label.append(select);
    } else {
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = parameter.placeholder;
      input.dataset.parameter = parameter.name;
      label.append(input);
    }
    container.append(label);
  });
}

function renderProcessFields(fields) {
  const options = processes
    .map((process) => `<option value="${process.id}">${process.name} (${process.versions})</option>`)
    .join("");
  fields.innerHTML = `
    <label class="editor-field">
      <span>SELECT PROCESS</span>
      <select class="process-select"><option value="">Choose a process…</option>${options}</select>
      <small>The as-run will resolve and preserve the selected process version.</small>
    </label>
    <div class="parameter-fields"><p class="parameter-empty">Choose a process to configure its parameters.</p></div>`;
  const select = fields.querySelector(".process-select");
  select.addEventListener("change", () => renderParameters(fields, select.value));
  select.focus();
}

function saveInstructionStep(card) {
  const instructions = card.querySelector(".instructions-input").value.trim();
  if (!instructions) {
    const input = card.querySelector(".instructions-input");
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return false;
  }

  const [firstLine, ...remainingLines] = instructions.split(/\r?\n/);
  const body = makeElement("div", "step-body");
  body.append(makeElement("h2", "", firstLine.trim()));
  const details = remainingLines.join("\n").trim();
  if (details) body.append(makeElement("p", "preserve-lines", details));

  const prompts = [...card.querySelectorAll(".record-prompt-row")]
    .map((row) => ({
      label: row.querySelector(".record-label").value.trim(),
      type: row.querySelector(".record-type").value,
      required: row.querySelector(".record-required").checked,
    }))
    .filter((prompt) => prompt.label);

  if (prompts.length) {
    const records = makeElement("div", "saved-records");
    prompts.forEach((prompt) => {
      const record = makeElement("div", "input-preview");
      record.append(makeElement("span", "", "↳"));
      const copy = makeElement("div");
      copy.append(
        makeElement("small", "", prompt.required ? "REQUIRED OPERATOR RESPONSE" : "OPTIONAL OPERATOR RESPONSE"),
        makeElement("strong", "", prompt.label),
      );
      record.append(copy, makeElement("span", "type-pill", prompt.type));
      records.append(record);
    });
    body.append(records);
  }
  card.classList.remove("linked");
  card.querySelector(".step-number").classList.remove("link-number");
  card.querySelector(".step-editor").replaceWith(body);
  return true;
}

function saveProcessStep(card) {
  const select = card.querySelector(".process-select");
  const process = processes.find((item) => item.id === select.value);
  if (!process) {
    select.setAttribute("aria-invalid", "true");
    select.focus();
    return false;
  }

  const body = makeElement("div", "step-body");
  const heading = makeElement("h2", "", process.name + " ");
  heading.append(makeElement("span", "link-arrow", "↗"));
  body.append(heading, makeElement("p", "", "Execute this process as part of the current procedure."));

  const meta = makeElement("div", "meta-line");
  meta.append(
    makeElement("span", "tag", process.id.toUpperCase()),
    makeElement("span", "constraint", `Available ${process.versions}`),
  );
  body.append(meta);

  const parameterInputs = [...card.querySelectorAll("[data-parameter]")];
  if (parameterInputs.length) {
    const parameterSummary = makeElement("div", "saved-parameters");
    parameterInputs.forEach((input) => {
      const value = input.value.trim();
      const chip = makeElement("span");
      chip.append(makeElement("code", "", input.dataset.parameter), document.createTextNode(` = ${value || "not set"}`));
      if (!value) chip.classList.add("unset");
      parameterSummary.append(chip);
    });
    body.append(parameterSummary);
  }

  card.classList.add("linked");
  card.querySelector(".step-number").classList.add("link-number");
  card.querySelector(".step-number").textContent = "↳";
  card.querySelector(".step-editor").replaceWith(body);
  return true;
}

function saveStep(card) {
  const kind = card.querySelector(".editor-type").value;
  const saved = kind === "step" ? saveInstructionStep(card) : saveProcessStep(card);
  if (!saved) return;

  const menu = makeElement("button", "step-menu", "•••");
  menu.type = "button";
  menu.setAttribute("aria-label", "Step options");
  card.append(menu);
  card.classList.remove("editing");
  card.classList.add("just-added");
  addButton.disabled = false;
  renumberSteps();
  updateSummary();
}

function switchEditorType(card) {
  const fields = card.querySelector(".dynamic-editor-fields");
  const type = card.querySelector(".editor-type").value;
  if (type === "step") renderStepFields(fields);
  else renderProcessFields(fields);
}

function addStep() {
  const existingEditor = document.querySelector(".step-card.editing");
  if (existingEditor) {
    existingEditor.querySelector("input, textarea, select")?.focus();
    return;
  }

  const stepNumber = document.querySelectorAll(".steps-column > .step-card").length + 1;
  const card = makeElement("article", "step-card editing just-added");
  card.innerHTML = `
    <div class="drag" aria-hidden="true">⠿</div>
    <div class="step-number">${stepNumber}</div>
    <div class="step-editor">
      <div class="editor-kind">
        <label for="new-step-type">TYPE</label>
        <div class="segmented-type" role="group" aria-label="Item type">
          <select class="editor-type" id="new-step-type">
            <option value="step">Step</option>
            <option value="process">Process</option>
          </select>
        </div>
      </div>
      <div class="dynamic-editor-fields"></div>
      <div class="editor-actions">
        <span class="editor-hint">Esc to cancel</span>
        <button class="btn ghost small cancel-step" type="button">Cancel</button>
        <button class="btn primary small save-step" type="button">Add to procedure</button>
      </div>
    </div>`;

  addButton.before(card);
  addButton.disabled = true;
  card.querySelector(".editor-type").addEventListener("change", () => switchEditorType(card));
  card.querySelector(".save-step").addEventListener("click", () => saveStep(card));
  card.querySelector(".cancel-step").addEventListener("click", () => closeEditor(card));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeEditor(card);
  });
  switchEditorType(card);
  card.scrollIntoView({ behavior: "smooth", block: "center" });
}

function buildEditor(initialType) {
  const editor = makeElement("div", "step-editor");
  editor.innerHTML = `
    <div class="editor-kind">
      <label for="editing-step-type">TYPE</label>
      <select class="editor-type" id="editing-step-type">
        <option value="step">Step</option>
        <option value="process">Process</option>
      </select>
    </div>
    <div class="dynamic-editor-fields"></div>
    <div class="editor-actions">
      <span class="editor-hint">Esc to cancel</span>
      <button class="btn ghost small cancel-step" type="button">Cancel</button>
      <button class="btn primary small save-step" type="button">Save changes</button>
    </div>`;
  editor.querySelector(".editor-type").value = initialType;
  return editor;
}

function editCard(card) {
  const otherEditor = document.querySelector(".step-card.editing");
  if (otherEditor && otherEditor !== card) {
    otherEditor.querySelector("input, textarea, select")?.focus();
    return;
  }

  const originalCard = card.cloneNode(true);
  const originalBody = card.querySelector(".step-body");
  const initialType = card.classList.contains("linked") ? "process" : "step";
  const title = originalBody.querySelector("h2")?.childNodes[0]?.textContent.trim() || "";
  const description = originalBody.querySelector(":scope > p")?.textContent.trim() || "";
  const instructionText = [title, description].filter(Boolean).join("\n\n");
  const recordPrompts = [...originalBody.querySelectorAll(".input-preview")].map((preview) => ({
    label: preview.querySelector("strong")?.textContent.trim() || "",
    type: preview.querySelector(".type-pill")?.textContent.trim() || "Text",
    required: (preview.querySelector("small")?.textContent.trim() || "").startsWith("REQUIRED"),
  }));
  const tag = originalBody.querySelector(".tag")?.textContent.trim().toLowerCase() || "";
  const selectedProcess = processes.find((process) =>
    process.id === tag || process.name.toLowerCase() === title.toLowerCase(),
  );
  const savedParameterValues = {};
  originalBody.querySelectorAll(".saved-parameters > span").forEach((chip) => {
    const key = chip.querySelector("code")?.textContent.trim();
    const value = chip.textContent.split("=").slice(1).join("=").trim();
    if (key && value !== "not set") savedParameterValues[key] = value;
  });

  const editor = buildEditor(initialType);
  originalBody.replaceWith(editor);
  card.querySelector(".step-menu")?.remove();
  card.classList.add("editing");
  addButton.disabled = true;

  const typeSelect = editor.querySelector(".editor-type");
  typeSelect.addEventListener("change", () => switchEditorType(card));
  switchEditorType(card);

  if (initialType === "step") {
    editor.querySelector(".instructions-input").value = instructionText;
    const promptContainer = editor.querySelector(".record-prompts");
    recordPrompts.forEach((prompt) => {
      appendRecordPrompt(promptContainer);
      const row = promptContainer.lastElementChild;
      row.querySelector(".record-label").value = prompt.label;
      row.querySelector(".record-type").value = prompt.type;
      row.querySelector(".record-required").checked = prompt.required;
    });
    editor.querySelector(".instructions-input").focus();
  } else if (selectedProcess) {
    const processSelect = editor.querySelector(".process-select");
    processSelect.value = selectedProcess.id;
    renderParameters(editor.querySelector(".dynamic-editor-fields"), selectedProcess.id);
    Object.entries(savedParameterValues).forEach(([key, value]) => {
      const input = editor.querySelector(`[data-parameter="${key}"]`);
      if (input) input.value = value;
    });
  }

  editor.querySelector(".save-step").addEventListener("click", () => saveStep(card));
  const restore = () => {
    card.replaceWith(originalCard);
    addButton.disabled = false;
  };
  editor.querySelector(".cancel-step").addEventListener("click", restore);
  card.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && card.classList.contains("editing")) restore();
  });
  card.scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeCardMenus(except) {
  document.querySelectorAll(".card-menu").forEach((menu) => {
    if (menu !== except) menu.remove();
  });
}

function openCardMenu(button) {
  const existing = button.parentElement.querySelector(".card-menu");
  if (existing) {
    existing.remove();
    return;
  }
  closeCardMenus();
  const menu = makeElement("div", "card-menu");
  menu.setAttribute("role", "menu");
  menu.innerHTML = `
    <button class="menu-edit" type="button" role="menuitem"><span>✎</span>Edit</button>
    <button class="menu-delete" type="button" role="menuitem"><span>⌫</span>Delete</button>`;
  button.parentElement.append(menu);
  menu.querySelector(".menu-edit").focus();
}

document.querySelector(".steps-column").addEventListener("click", (event) => {
  const menuButton = event.target.closest(".step-menu");
  if (menuButton) {
    event.stopPropagation();
    openCardMenu(menuButton);
    return;
  }

  const editButton = event.target.closest(".menu-edit");
  if (editButton) {
    const card = editButton.closest(".step-card");
    closeCardMenus();
    editCard(card);
    return;
  }

  const deleteButton = event.target.closest(".menu-delete");
  if (deleteButton) {
    const card = deleteButton.closest(".step-card");
    closeCardMenus();
    card.classList.add("deleting");
    window.setTimeout(() => {
      card.remove();
      renumberSteps();
      updateSummary();
    }, 160);
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".card-menu, .step-menu")) closeCardMenus();
});

addButton.addEventListener("click", addStep);
editProcedureButton.addEventListener("click", openProcedureEditor);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCardMenus();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    addStep();
  }
});
