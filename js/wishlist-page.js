const byId = (id) => document.getElementById(id);

// 2 across on phones and tablets, 4 on desktop
const CARD_COLUMNS =
  "column is-half-mobile is-half-tablet is-one-quarter-desktop";

// Updates the "3 saved" line, and shows the empty message when nothing is left
function updateCount() {
  const count = byId("wish-grid").children.length;
  byId("wish-count").textContent = count ? `${count} saved` : "";
  byId("wish-empty").classList.toggle("is-hidden", count > 0);
}

async function init() {
  const status = byId("wish-status");
  const session = await getSession();
  if (!session) {
    status.textContent = "";
    return byId("wish-login").classList.remove("is-hidden");
  }

  try {
    // Row-level security means this can only return YOUR saved products
    const { data, error } = await vaultDb
      .from("wishlist_items")
      .select("product_id")
      .order("created_at", { ascending: false });
    if (error) throw error;

    const ids = data.map((row) => row.product_id);
    if (!ids.length) {
      status.textContent = "";
      return updateCount();
    }

    const response = await fetch(
      `${CONFIG.API_URL}/api/products?ids=${ids.join(",")}`,
    );
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    const products = await response.json();

    // The server returns them in any order, so put them back in saved order
    const byProduct = new Map(products.map((product) => [product.id, product]));
    const ordered = ids.map((id) => byProduct.get(id)).filter(Boolean);

    status.textContent = "";
    byId("wish-grid").replaceChildren(
      ...ordered.map((product) => makeProductCard(product, CARD_COLUMNS)),
    );
    fillRatings(byId("wish-grid"));
    updateCount();
  } catch (error) {
    console.error(error);
    status.textContent =
      "Couldn't load your wishlist right now. Is the server running?";
  }
}

// Un-hearting a product here removes its card right away
window.addEventListener("wishlist-changed", (event) => {
  if (event.detail.saved) return;
  const card = byId("wish-grid").querySelector(
    `[data-product-id="${event.detail.id}"]`,
  );
  if (card) card.remove();
  updateCount();
});

init();
