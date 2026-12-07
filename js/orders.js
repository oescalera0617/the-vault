const byId = (id) => document.getElementById(id);

const METHOD_LABELS = {
  card: "Card (demo)",
  apple_pay: "Apple Pay (demo)",
  klarna: "Klarna (demo)",
  store_credit: "Store credit",
};

function totalRow(label, value, className = "vault-summary-row") {
  const row = el("div", className);
  row.append(el("span", "", label), el("strong", "", value));
  return row;
}

function makeOrderCard(order, isNew) {
  const card = el("article", isNew ? "vault-order is-new" : "vault-order");

  const date = new Date(order.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const title = el("div");
  title.append(
    el("h2", "vault-order-title", `Order #${order.id}`),
    el("p", "vault-order-date", date),
  );
  const head = el("div", "vault-order-head");
  head.append(title, el("span", "vault-tag", order.status));

  const items = el("ul", "vault-order-items");
  [...(order.order_items || [])]
    .sort((a, b) => a.id - b.id)
    .forEach((item) => {
      const li = el("li");
      li.append(
        el("span", "", `${item.quantity} × ${item.product_name}`),
        el("span", "", fromCents(toCents(item.unit_price) * item.quantity)),
      );
      items.append(li);
    });

  card.append(head, items, totalRow("Subtotal", money(order.subtotal)));
  if (Number(order.credit_applied) > 0) {
    card.append(
      totalRow("Store credit used", `-${money(order.credit_applied)}`),
    );
  }
  card.append(
    totalRow(
      `Paid with ${METHOD_LABELS[order.payment_method] || order.payment_method}`,
      money(order.total_paid),
      "vault-summary-row is-total",
    ),
    el(
      "p",
      "vault-order-ship",
      `Ships to ${order.ship_name}, ${order.ship_address}, ${order.ship_city}, ${order.ship_state} ${order.ship_zip}`,
    ),
  );
  return card;
}

async function init() {
  const status = byId("orders-status");
  const session = await getSession();
  if (!session) {
    status.textContent = "";
    return byId("orders-login").classList.remove("is-hidden");
  }

  // Only a plain number is accepted from the address bar
  const placed = new URLSearchParams(location.search).get("placed");
  const placedId = /^\d+$/.test(placed || "") ? Number(placed) : null;
  if (placedId) {
    const box = byId("orders-message");
    box.textContent = `Order #${placedId} placed. This is a demo store, so nothing was charged.`;
    box.className = "notification is-info";
  }

  try {
    const orders = await authedFetch("/api/orders");
    status.textContent = orders.length
      ? ""
      : "You haven't placed any orders yet.";
    byId("orders-list").replaceChildren(
      ...orders.map((order) => makeOrderCard(order, order.id === placedId)),
    );
  } catch (error) {
    console.error(error);
    status.textContent =
      "Couldn't load your orders right now. Is the server running?";
  }
}

init();
