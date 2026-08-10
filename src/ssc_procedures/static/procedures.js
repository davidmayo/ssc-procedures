const modal = document.querySelector("#new-procedure-modal");
const openButton = document.querySelector("#new-procedure");
const closeButton = document.querySelector(".modal-close");
const cancelButton = document.querySelector(".modal-cancel");
const form = document.querySelector("#new-procedure-form");
const idInput = document.querySelector("#new-procedure-id");
const error = document.querySelector("#procedure-id-error");
const search = document.querySelector("#procedure-search");
const rows = [...document.querySelectorAll(".procedure-row")];
const emptyState = document.querySelector("#catalog-empty");

function openModal() {
  modal.hidden = false;
  document.body.classList.add("modal-open");
  idInput.value = "";
  error.textContent = "";
  idInput.removeAttribute("aria-invalid");
  idInput.focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  openButton.focus();
}

openButton.addEventListener("click", openModal);
closeButton.addEventListener("click", closeModal);
cancelButton.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden) closeModal();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const id = idInput.value.trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    idInput.setAttribute("aria-invalid", "true");
    error.textContent = "Enter a valid ID such as inspect-antenna-array.";
    idInput.focus();
    return;
  }
  location.href = `/procedures/edit/${encodeURIComponent(id)}`;
});

search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  let matches = 0;
  rows.forEach((row) => {
    const visible = row.dataset.search.includes(query);
    row.hidden = !visible;
    if (visible) matches += 1;
  });
  emptyState.hidden = matches !== 0;
});
