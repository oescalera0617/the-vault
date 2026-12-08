const byId = (id) => document.getElementById(id);
const show = (id, visible) => byId(id).classList.toggle("is-hidden", !visible);

let cart = [];
let productMap = new Map();
let balanceCents = 0;
let subtotalCents = 0;

function showMessage(text) {
  const box = byId("checkout-message");
  box.textContent = text;
  box.className = "notification is-danger";
}

// How much store credit is used, and what's left to pay.
// (The server recalculates all of this itself. This is just for display.)
function computeTotals() {
  const useCredit = byId("use-credit").checked;
  const creditCents = useCredit ? Math.min(balanceCents, subtotalCents) : 0;
  return { creditCents, dueCents: subtotalCents - creditCents };
}

function updateTotals() {
  const { creditCents, dueCents } = computeTotals();
  byId("sum-subtotal").textContent = fromCents(subtotalCents);
  byId("sum-credit").textContent = `-${fromCents(creditCents)}`;
  byId("sum-due").textContent = fromCents(dueCents);
  show("sum-credit-row", creditCents > 0);
  show("payment-group", dueCents > 0); // fully covered by credit: no payment needed
}

function renderSummary() {
  const lines = byId("summary-lines");
  lines.replaceChildren();
  subtotalCents = 0;

  cart.forEach((item) => {
    const product = productMap.get(item.id);
    const lineCents = toCents(product.price) * item.qty;
    subtotalCents += lineCents;

    const row = el("div", "vault-summary-line");
    row.append(
      el("span", "", `${item.qty} × ${product.name}`),
      el("span", "", fromCents(lineCents)),
    );
    lines.append(row);
  });

  if (balanceCents > 0) {
    byId("credit-label").textContent =
      `Use my store credit (${fromCents(balanceCents)} available)`;
    show("credit-row", true);
  }
  updateTotals();
}

async function init() {
  const session = await getSession();
  if (!session) {
    byId("checkout-status").textContent = "";
    return show("checkout-login", true);
  }

  cart = readCart();
  if (!cart.length) {
    byId("checkout-status").textContent = "";
    return show("checkout-empty", true);
  }

  try {
    const ids = cart.map((item) => item.id).join(",");
    const response = await fetch(`${CONFIG.API_URL}/api/products?ids=${ids}`);
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    const products = await response.json();
    productMap = new Map(products.map((product) => [product.id, product]));

    // Remove anything that vanished or sold out, and trim to stock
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
      cart = cleaned;
      showMessage(
        "Some items in your cart changed because of stock. Please review your order.",
      );
    }
    if (!cart.length) {
      byId("checkout-status").textContent = "";
      return show("checkout-empty", true);
    }

    // Row-level security means this can only return YOUR profile
    const { data: profile } = await vaultDb
      .from("profiles")
      .select("store_credit")
      .eq("id", session.user.id)
      .maybeSingle();
    balanceCents = toCents(profile ? profile.store_credit : 0);

    byId("checkout-status").textContent = "";
    show("checkout-body", true);
    renderSummary();
  } catch (error) {
    console.error(error);
    byId("checkout-status").textContent =
      "Couldn't load checkout right now. Is the server running?";
  }
}

byId("use-credit").addEventListener("change", updateTotals);

byId("checkout-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  byId("checkout-message").className = "notification is-hidden";

  const button = byId("place-order");
  button.disabled = true; // stops double-clicks from placing two orders
  button.textContent = "Placing order…";

  try {
    const { dueCents } = computeTotals();
    const chosen = document.querySelector('input[name="payment"]:checked');

    // authedFetch (from db.js) attaches your login token and throws readable errors
    const body = await authedFetch("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        items: cart,
        paymentMethod: dueCents === 0 ? "store_credit" : chosen.value,
        useCredit: byId("use-credit").checked,
        shipping: {
          name: byId("ship-name").value.trim(),
          address: byId("ship-address").value.trim(),
          city: byId("ship-city").value.trim(),
          state: byId("ship-state").value.trim(),
          zip: byId("ship-zip").value.trim(),
        },
      }),
    });

    clearCart();
    location.href = `orders.html?placed=${encodeURIComponent(body.id)}`;
  } catch (error) {
    showMessage(error.message);
    button.disabled = false;
    button.textContent = "Place order (demo)";
  }
});

init();
