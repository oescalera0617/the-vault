// Product detail page: loads one product using the ?id= in the address bar.
const byId = (id) => document.getElementById(id);

function showError(message) {
  byId("product-status").textContent = message;
  byId("product-detail").replaceChildren();
}

// One row of the details list: label on the left, value on the right
function specRow(label, value) {
  const row = el("div", "vault-spec-row");
  row.append(el("span", "", label), el("strong", "", value));
  return row;
}

function renderProduct(product) {
  document.title = `${product.name} · ${CONFIG.STORE_NAME}`;
  applyBrandTheme(product.brand);
  byId("product-status").textContent = "";

  const stock = Number(product.stock);
  const soldOut = stock <= 0;
  const category = CONFIG.CATEGORIES.find((c) => c.value === product.category);

  // Left: the picture
  const left = el("div", "column is-half");
  left.append(makeProductArt(product, "vault-detail-art"));

  // Right: the details
  const availability = el("p", "vault-product-stock", stockLabel(stock));
  if (soldOut) availability.classList.add("is-soldout");

  // Buttons are placeholders until the cart and wishlist exist
  const addButton = el(
    "button",
    "button is-dark is-medium vault-detail-add",
    soldOut ? "Sold out" : "Add to cart",
  );
  addButton.type = "button";
  addButton.disabled = soldOut;
  addButton.dataset.productId = product.id;
  if (!soldOut) wireAddButton(addButton, product);

  const heart = el(
    "button",
    "button is-dark is-outlined vault-heart vault-detail-heart",
  );
  heart.type = "button";
  heart.setAttribute("aria-label", "Save to wishlist");
  const heartIcon = el("i", "fa-solid fa-heart");
  heartIcon.setAttribute("aria-hidden", "true");
  heart.append(heartIcon);
  wireHeart(heart, product.id);

  const actions = el("div", "vault-detail-actions");
  actions.append(addButton, heart);

  const specs = el("div", "vault-specs");
  specs.append(
    specRow("Brand", product.brand),
    specRow("Console", product.console),
    specRow("Type", category ? category.label : product.category),
    specRow("Condition", product.condition),
    specRow("Availability", stockLabel(stock)),
  );

  const right = el("div", "column is-half");
  const topRating = el("p", "vault-rating");
  topRating.dataset.productId = product.id;
  topRating.hidden = true;
  right.append(
    el("span", "vault-tag", product.brand),
    el("h1", "vault-detail-name", product.name),
    el("p", "vault-detail-meta", `${product.console} · ${product.condition}`),
    topRating,
    el("p", "vault-detail-price", money(product.price)),
    availability,
    el(
      "p",
      "vault-detail-description",
      product.description || "No description yet.",
    ),
    actions,
    specs,
  );

  if (soldOut) {
    actions.after(
      el(
        "p",
        "vault-note",
        "Sold out. Tap the heart and we'll alert you when it's back.",
      ),
    );
  }

  byId("product-detail").replaceChildren(left, right);
  fillRatings(byId("product-detail"));
}

async function loadProduct() {
  const id = new URLSearchParams(location.search).get("id");

  // Only whole numbers are valid ids
  if (!/^\d+$/.test(id || ""))
    return showError("We couldn't find that product.");

  try {
    const response = await fetch(`${CONFIG.API_URL}/api/products/${id}`);
    if (response.status === 404)
      return showError("We couldn't find that product.");
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    renderProduct(await response.json());
  } catch (error) {
    console.error(error);
    showError("Couldn't load this product right now. Is the server running?");
  }
}

// If you came from the browse page, "Back" returns to your filtered view
if (document.referrer) {
  const from = new URL(document.referrer);
  if (from.origin === location.origin && from.pathname.includes("browse")) {
    byId("back-link").href = document.referrer;
  }
}

loadProduct();
