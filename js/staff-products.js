const byId = (id) => document.getElementById(id);
const show = (id, visible) => byId(id).classList.toggle("is-hidden", !visible);

let products = [];
let editingId = null; // null means the form is adding a new product

function showMessage(text, type) {
  const box = byId("sp-message");
  box.textContent = text;
  box.className = `notification ${type}`;
}

// Fills a <select> with a placeholder first, then the options
function fillSelect(id, placeholder, options) {
  const select = byId(id);
  const first = document.createElement("option");
  first.value = "";
  first.textContent = placeholder;
  select.append(first);
  options.forEach(({ value, label }) => {
    const item = document.createElement("option");
    item.value = value;
    item.textContent = label;
    select.append(item);
  });
}

// ---------- The form ----------
function readForm() {
  return {
    name: byId("p-name").value.trim(),
    brand: byId("p-brand").value,
    category: byId("p-category").value,
    console: byId("p-console").value.trim(),
    condition: byId("p-condition").value,
    price: byId("p-price").value,
    stock: byId("p-stock").value,
    imageUrl: byId("p-image").value.trim(),
    description: byId("p-description").value.trim(),
  };
}

function resetForm() {
  editingId = null;
  byId("product-form").reset();
  byId("form-heading").textContent = "Add a product";
  byId("save-product").textContent = "Add product";
  show("cancel-edit", false);
}

function startEdit(product) {
  editingId = product.id;
  byId("p-name").value = product.name;
  byId("p-brand").value = product.brand;
  byId("p-category").value = product.category;
  byId("p-console").value = product.console;
  byId("p-condition").value = product.condition;
  byId("p-price").value = product.price;
  byId("p-stock").value = product.stock;
  byId("p-image").value = product.image_url || "";
  byId("p-description").value = product.description || "";

  byId("form-heading").textContent = `Edit: ${product.name}`;
  byId("save-product").textContent = "Save changes";
  show("cancel-edit", true);
  byId("sp-message").className = "notification is-hidden";
  byId("product-form").closest("section").scrollIntoView({ block: "start" });
  byId("p-name").focus();
}

byId("cancel-edit").addEventListener("click", resetForm);

byId("product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  byId("sp-message").className = "notification is-hidden";

  const button = byId("save-product");
  const label = button.textContent;
  button.disabled = true; // stops double-clicks from saving twice
  button.textContent = "Saving…";

  const wasEditing = editingId !== null;
  try {
    await authedFetch(
      wasEditing ? `/api/staff/products/${editingId}` : "/api/staff/products",
      { method: wasEditing ? "PUT" : "POST", body: JSON.stringify(readForm()) },
    );
    resetForm();
    showMessage(wasEditing ? "Product saved." : "Product added.", "is-info");
    await loadProducts();
  } catch (error) {
    showMessage(error.message, "is-danger");
    button.textContent = label;
  }
  button.disabled = false;
});

// ---------- The list ----------
function makeRow(product) {
  const row = el("article", "vault-staff-row");

  const stock = Number(product.stock);
  const stockText = stock <= 0 ? "Sold out" : `${stock} in stock`;

  const info = el("div");
  info.append(
    el("p", "vault-staff-name", product.name),
    el(
      "p",
      "vault-staff-meta",
      `${product.brand} · ${product.console} · ${product.condition} · ${money(product.price)} · ${stockText}`,
    ),
  );

  const edit = el("button", "button is-dark is-outlined is-small", "Edit");
  edit.type = "button";
  edit.addEventListener("click", () => startEdit(product));

  const remove = el("button", "button is-dark is-small", "Delete");
  remove.type = "button";
  remove.addEventListener("click", () => deleteProduct(product, remove));

  const actions = el("div", "vault-staff-actions");
  actions.append(edit, remove);

  row.append(info, actions);
  return row;
}

function renderList() {
  const term = byId("product-search").value.trim().toLowerCase();
  const shown = products.filter((p) => p.name.toLowerCase().includes(term));

  byId("sp-count").textContent =
    `${shown.length} ${shown.length === 1 ? "product" : "products"}`;
  byId("sp-list").replaceChildren(...shown.map(makeRow));
}

async function deleteProduct(product, button) {
  const sure = window.confirm(
    `Delete "${product.name}"? This can't be undone. Past orders keep their record of it.`,
  );
  if (!sure) return;

  button.disabled = true;
  try {
    await authedFetch(`/api/staff/products/${product.id}`, {
      method: "DELETE",
    });
    if (editingId === product.id) resetForm();
    showMessage("Product deleted.", "is-info");
    await loadProducts();
  } catch (error) {
    showMessage(error.message, "is-danger");
    button.disabled = false;
  }
}

async function loadProducts() {
  try {
    // The product list is public, so this is a normal request
    const response = await fetch(`${CONFIG.API_URL}/api/products`);
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    products = await response.json();
    byId("sp-status").textContent = "";
    renderList();
  } catch (error) {
    console.error(error);
    byId("sp-status").textContent =
      "Couldn't load products right now. Is the server running?";
  }
}

byId("product-search").addEventListener("input", renderList);

// ---------- Start ----------
async function init() {
  const session = await getSession();
  if (!session) {
    byId("sp-status").textContent = "";
    return show("sp-login", true);
  }

  // Are you allowed here? The server decides.
  try {
    await authedFetch("/api/staff/me");
  } catch (error) {
    byId("sp-status").textContent =
      error.status === 403 ? "This page is for staff only." : error.message;
    return;
  }

  fillSelect(
    "p-brand",
    "Choose a brand",
    CONFIG.BRANDS.map((b) => ({ value: b, label: b })),
  );
  fillSelect("p-category", "Choose a type", CONFIG.CATEGORIES);
  fillSelect(
    "p-condition",
    "Choose a condition",
    CONFIG.TRADE_CONDITIONS.map((c) => ({ value: c, label: c })),
  );

  // Suggest the console names already used by existing products
  try {
    const response = await fetch(`${CONFIG.API_URL}/api/consoles`);
    if (response.ok) {
      const consoles = await response.json();
      byId("console-list").replaceChildren(
        ...consoles.map((name) => {
          const option = document.createElement("option");
          option.value = name;
          return option;
        }),
      );
    }
  } catch (error) {
    console.error(error); // suggestions are optional, so the page still works
  }

  show("sp-body", true);
  byId("sp-status").textContent = "Loading…";
  loadProducts();
}

init();
