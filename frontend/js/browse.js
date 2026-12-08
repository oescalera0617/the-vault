// Browse page: search, filters, and sorting.
// Everything is kept in the address bar, so a filtered view can be
// bookmarked or shared, e.g. browse.html?brand=Sega&sort=price_asc

const byId = (id) => document.getElementById(id);

const filterForm = byId("filter-form");
const resultsGrid = byId("browse-grid");
const statusText = byId("browse-status");
const countText = byId("result-count");

// Card widths: 2 across on phones and tablets, 3 on desktop (beside the sidebar)
const CARD_COLUMNS =
  "column is-half-mobile is-half-tablet is-one-third-desktop";

// Each search gets a number. If a slower, older search finishes after a
// newer one, its answer is ignored instead of overwriting the page.
let requestNumber = 0;

// ---------- Build a group of checkboxes ----------
function addCheckboxes(containerId, name, options) {
  const container = byId(containerId);
  options.forEach(({ value, label }) => {
    const wrapper = el("label", "vault-check");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.value = value;
    wrapper.append(input, el("span", "", label));
    container.append(wrapper);
  });
}

function checkedValues(name) {
  const boxes = filterForm.querySelectorAll(`input[name="${name}"]:checked`);
  return [...boxes].map((box) => box.value);
}

// ---------- Address bar -> form ----------
function applyUrlToForm() {
  const params = new URLSearchParams(location.search);

  byId("search-input").value = params.get("search") || "";
  byId("sort-select").value = params.get("sort") || "name";
  if (!byId("sort-select").value) byId("sort-select").value = "name"; // unknown sort
  byId("min-price").value = params.get("min_price") || "";
  byId("max-price").value = params.get("max_price") || "";
  byId("in-stock").checked = params.get("in_stock") === "true";

  ["brand", "category", "console"].forEach((name) => {
    const selected = (params.get(name) || "").split(",");
    filterForm.querySelectorAll(`input[name="${name}"]`).forEach((box) => {
      box.checked = selected.includes(box.value);
    });
  });
}

// ---------- Form -> address bar / API request ----------
function formToParams() {
  const params = new URLSearchParams();

  const search = byId("search-input").value.trim();
  if (search) params.set("search", search);

  ["brand", "category", "console"].forEach((name) => {
    const chosen = checkedValues(name);
    if (chosen.length) params.set(name, chosen.join(","));
  });

  const min = byId("min-price").value;
  const max = byId("max-price").value;
  if (min !== "") params.set("min_price", min);
  if (max !== "") params.set("max_price", max);
  if (byId("in-stock").checked) params.set("in_stock", "true");

  const sort = byId("sort-select").value;
  if (sort !== "name") params.set("sort", sort);

  return params;
}

// ---------- Show the results ----------
function showResults(products) {
  resultsGrid.replaceChildren(
    ...products.map((product) => makeProductCard(product, CARD_COLUMNS)),
  );
  fillRatings(resultsGrid);
  countText.textContent = `${products.length} ${products.length === 1 ? "result" : "results"}`;
  statusText.textContent = products.length
    ? ""
    : "Nothing matches those filters.";
}

function updateFilterButton(params) {
  // Count active filters (not the search box or sort order)
  const keys = [
    "brand",
    "category",
    "console",
    "min_price",
    "max_price",
    "in_stock",
  ];
  const active = keys.filter((key) => params.has(key)).length;
  byId("filter-toggle").textContent = active
    ? `Filters (${active})`
    : "Filters";
}

async function loadResults() {
  const params = formToParams();
  // One brand ticked? Dress the page in that brand's colors.
  const chosenBrands = checkedValues("brand");
  applyBrandTheme(chosenBrands.length === 1 ? chosenBrands[0] : null);
  history.replaceState(
    null,
    "",
    params.toString() ? `?${params}` : location.pathname,
  );
  updateFilterButton(params);

  const thisRequest = ++requestNumber;
  statusText.textContent = "Loading…";

  try {
    const response = await fetch(`${CONFIG.API_URL}/api/products?${params}`);
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    const products = await response.json();
    if (thisRequest !== requestNumber) return; // a newer search replaced this one
    showResults(products);
  } catch (error) {
    if (thisRequest !== requestNumber) return;
    console.error(error);
    resultsGrid.replaceChildren();
    countText.textContent = "";
    statusText.textContent =
      "Couldn't load products right now. Is the server running?";
  }
}

// ---------- Wiring ----------
filterForm.addEventListener("submit", (event) => event.preventDefault());
filterForm.addEventListener("change", loadResults);
byId("sort-select").addEventListener("change", loadResults);

// Wait until typing pauses for 0.3 seconds, so we don't search on every keystroke
let searchTimer;
byId("search-input").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadResults, 300);
});

byId("clear-filters").addEventListener("click", () => {
  filterForm.reset();
  byId("search-input").value = "";
  byId("sort-select").value = "name";
  loadResults();
});

// Phones: show and hide the filter panel
byId("filter-toggle").addEventListener("click", () => {
  const isOpen = byId("filters").classList.toggle("is-open");
  byId("filter-toggle").setAttribute("aria-expanded", String(isOpen));
});

// ---------- Start ----------
async function init() {
  addCheckboxes(
    "brand-options",
    "brand",
    CONFIG.BRANDS.map((b) => ({ value: b, label: b })),
  );
  addCheckboxes("category-options", "category", CONFIG.CATEGORIES);

  try {
    const response = await fetch(`${CONFIG.API_URL}/api/consoles`);
    if (response.ok) {
      const consoles = await response.json();
      addCheckboxes(
        "console-options",
        "console",
        consoles.map((c) => ({ value: c, label: c })),
      );
    }
  } catch (error) {
    console.error(error); // the page still works, just without the console filter
  }

  applyUrlToForm(); // so links like browse.html?brand=Sega start filtered
  loadResults();
}

init();
