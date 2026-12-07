const byId = (id) => document.getElementById(id);
let productMap = new Map(); // product id -> product details from the server

function setStatus(text) {
  byId("cart-status").textContent = text;
}

function showNotice(text) {
  const box = byId("cart-message");
  box.textContent = text;
  box.className = "notification is-info";
}

// A small round icon button. (The vault-heart class keeps it out of the
// padding rules we set for regular buttons earlier.)
function iconButton(iconClass, label, onClick, disabled = false) {
  const button = el(
    "button",
    "button is-dark is-outlined is-small vault-heart vault-icon-btn",
  );
  button.type = "button";
  button.disabled = disabled;
  button.setAttribute("aria-label", label);
  const icon = el("i", iconClass);
  icon.setAttribute("aria-hidden", "true");
  button.append(icon);
  button.addEventListener("click", onClick);
  return button;
}

function changeQty(id, qty) {
  setCartQty(id, qty);
  renderCart();
}

function makeCartRow(product, qty) {
  const maxQty = Math.min(MAX_PER_ITEM, Number(product.stock));
  const row = el("article", "vault-cart-row");

  const name = el("a", "vault-cart-name", product.name);
  name.href = `product.html?id=${encodeURIComponent(product.id)}`;

  const info = el("div", "vault-cart-info");
  info.append(
    name,
    el("p", "vault-product-meta", `${product.console} · ${product.condition}`),
    el("p", "vault-cart-unit", `${money(product.price)} each`),
  );

  const actions = el("div", "vault-stepper");
  actions.append(
    iconButton("fa-solid fa-minus", "Decrease quantity", () =>
      changeQty(product.id, qty - 1),
    ),
    el("span", "vault-stepper-qty", String(qty)),
    iconButton(
      "fa-solid fa-plus",
      "Increase quantity",
      () => changeQty(product.id, qty + 1),
      qty >= maxQty,
    ),
    iconButton("fa-solid fa-trash", `Remove ${product.name}`, () =>
      changeQty(product.id, 0),
    ),
  );

  const side = el("div", "vault-cart-side");
  side.append(
    el("p", "vault-cart-total", fromCents(toCents(product.price) * qty)),
    actions,
  );

  row.append(makeProductArt(product, "vault-cart-art"), info, side);
  return row;
}

function renderCart() {
  const rows = readCart()
    .map((item) => ({ product: productMap.get(item.id), qty: item.qty }))
    .filter((row) => row.product);

  const list = byId("cart-items");
  list.replaceChildren();

  if (!rows.length) {
    setStatus("Your cart is empty.");
    byId("cart-empty").classList.remove("is-hidden");
    byId("cart-summary-col").classList.add("is-hidden");
    return;
  }

  setStatus("");
  byId("cart-empty").classList.add("is-hidden");
  byId("cart-summary-col").classList.remove("is-hidden");

  let subtotalCents = 0;
  let itemCount = 0;
  rows.forEach(({ product, qty }) => {
    subtotalCents += toCents(product.price) * qty;
    itemCount += qty;
    list.append(makeCartRow(product, qty));
  });

  byId("cart-subtotal").textContent = fromCents(subtotalCents);
  byId("cart-item-count").textContent =
    `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
}

async function loadCart() {
  const cart = readCart();
  if (!cart.length) return renderCart();

  try {
    const ids = cart.map((item) => item.id).join(",");
    const response = await fetch(`${CONFIG.API_URL}/api/products?ids=${ids}`);
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    const products = await response.json();
    productMap = new Map(products.map((product) => [product.id, product]));

    // Drop items that disappeared or sold out, and trim quantities to stock
    const cleaned = [];
    cart.forEach((item) => {
      const product = productMap.get(item.id);
      if (!product || product.stock <= 0) return;
      cleaned.push({
        id: item.id,
        qty: Math.min(item.qty, product.stock, MAX_PER_ITEM),
      });
    });
    if (JSON.stringify(cleaned) !== JSON.stringify(cart)) {
      saveCart(cleaned);
      showNotice(
        "Some items were removed or adjusted because their stock changed.",
      );
    }
    renderCart();
  } catch (error) {
    console.error(error);
    setStatus("Couldn't load your cart right now. Is the server running?");
  }
}

loadCart();
