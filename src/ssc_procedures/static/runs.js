const search = document.querySelector("#run-search");
const filters = [...document.querySelectorAll(".run-filters button")];
const rows = [...document.querySelectorAll(".run-row")];
const empty = document.querySelector("#run-empty");
let activeFilter = "all";

function updateRows() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  rows.forEach((row) => {
    const matchesFilter = activeFilter === "all" || row.dataset.status === activeFilter;
    const matchesSearch = row.dataset.search.includes(query);
    row.hidden = !(matchesFilter && matchesSearch);
    if (!row.hidden) visible += 1;
  });
  empty.hidden = visible !== 0;
}

filters.forEach((button) => {
  button.addEventListener("click", () => {
    filters.forEach((item) => item.classList.remove("selected"));
    button.classList.add("selected");
    activeFilter = button.dataset.filter;
    updateRows();
  });
});
search.addEventListener("input", updateRows);
