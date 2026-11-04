// Small helper: make an element, optionally with a class and text.
// textContent treats text as plain text (never as HTML), which
// protects the page from malicious data.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Placeholder icons until real product photos exist
const CATEGORY_ICONS = { game: "💿", console: "🎮", accessory: "🕹️" };

function makeProductCard(product) {
  const column = el("div", "column is-half-mobile is-one-quarter-tablet");
  const card = el("article", "vault-product");
  card.dataset.brand = product.brand; // lets us theme by brand later

  card.append(
    el("div", "vault-product-art", CATEGORY_ICONS[product.category] || "🎮"),
    el("p", "vault-product-meta", `${product.brand} · ${product.console}`),
    el("h3", "vault-product-name", product.name),
    el("p", "vault-product-condition", product.condition),
    el("p", "vault-product-price", `$${Number(product.price).toFixed(2)}`),
  );

  column.append(card);
  return column;
}

async function loadProducts() {
  const grid = document.getElementById("product-grid");
  const status = document.getElementById("product-status");
  if (!grid) return; // this page has no product grid

  try {
    const response = await fetch(
      `${CONFIG.API_URL}/api/products?sort=newest&limit=${CONFIG.HOME_PRODUCT_COUNT}`,
    );
    if (!response.ok) throw new Error(`Server answered ${response.status}`);

    const products = await response.json();
    status.textContent = "";
    products.forEach((product) => grid.append(makeProductCard(product)));
  } catch (error) {
    console.error(error);
    status.textContent =
      "Couldn't load products right now. Is the server running?";
  }
}

loadProducts();
