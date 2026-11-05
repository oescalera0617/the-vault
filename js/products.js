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

// "Sold out" / "Only 2 left" / "In stock"
function stockLabel(stock) {
  if (stock <= 0) return "Sold out";
  if (stock <= 3) return `Only ${stock} left`;
  return "In stock";
}

function makeProductCard(product) {
  const column = el("div", "column is-half-mobile is-one-quarter-tablet");
  const card = el("article", "vault-product");
  card.dataset.brand = product.brand;

  const stock = Number(product.stock);
  const soldOut = stock <= 0;

  // Image tile, with the heart in its corner
  const media = el("div", "vault-product-media");
  const heart = el("button", "button is-dark is-outlined vault-heart");
  heart.type = "button";
  heart.setAttribute("aria-label", "Save to wishlist");

  // Font Awesome draws icons from CSS classes on an <i> element.
  // aria-hidden keeps screen readers from announcing it, since the
  // button's aria-label already describes it.
  const heartIcon = el("i", "fa-solid fa-heart");
  heartIcon.setAttribute("aria-hidden", "true");
  heart.append(heartIcon);

  media.append(
    el("div", "vault-product-art", CATEGORY_ICONS[product.category] || "🎮"),
    heart,
  );

  const name = el("h3", "vault-product-name", product.name);
  name.title = product.name; // shows the full name on hover if it's cut off

  // Price and availability
  const row = el("div", "vault-product-row");
  const availability = el("span", "vault-product-stock", stockLabel(stock));
  if (soldOut) availability.classList.add("is-soldout");
  row.append(
    el("span", "vault-product-price", `$${Number(product.price).toFixed(2)}`),
    availability,
  );

  // Placeholder until the cart exists
  const addButton = el(
    "button",
    "button is-dark is-fullwidth vault-add",
    soldOut ? "Sold out" : "Add to cart",
  );
  addButton.type = "button";
  addButton.disabled = soldOut;
  addButton.dataset.productId = product.id; // the cart will read this later

  card.append(
    media,
    el("span", "vault-tag", product.brand),
    name,
    el("p", "vault-product-meta", `${product.console} · ${product.condition}`),
    row,
    addButton,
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
