const byId = (id) => document.getElementById(id);
const show = (id, visible) => byId(id).classList.toggle("is-hidden", !visible);

function showMessage(text, type) {
  const box = byId("tradein-message");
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
  options.forEach((option) => {
    const item = document.createElement("option");
    item.value = option;
    item.textContent = option;
    select.append(item);
  });
}

function makeRequestCard(request) {
  const card = el("article", "vault-order");

  const date = new Date(request.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const title = el("div");
  title.append(
    el("h3", "vault-order-title", request.game_title),
    el(
      "p",
      "vault-order-date",
      `${request.console} · ${request.condition} · ${date}`,
    ),
  );
  const head = el("div", "vault-order-head");
  head.append(title, el("span", "vault-tag", request.status));
  card.append(head);

  if (request.status === "accepted") {
    card.append(
      el(
        "p",
        "vault-note",
        `Accepted! ${money(request.credit_amount)} was added to your store credit.`,
      ),
    );
  }
  if (request.status === "rejected") {
    card.append(
      el(
        "p",
        "vault-note",
        `Not accepted. Reason: ${request.reject_reason || "none given"}`,
      ),
    );
  }
  if (request.status === "pending") {
    const cancel = el(
      "button",
      "button is-dark is-outlined is-small mt-3",
      "Cancel request",
    );
    cancel.type = "button";
    cancel.addEventListener("click", () => cancelRequest(request.id, cancel));
    card.append(cancel);
  }
  return card;
}

async function loadRequests() {
  const status = byId("requests-status");
  try {
    const requests = await authedFetch("/api/trade-ins");
    status.textContent = requests.length
      ? ""
      : "You haven't requested any trade-ins yet.";
    byId("requests-list").replaceChildren(...requests.map(makeRequestCard));
  } catch (error) {
    console.error(error);
    status.textContent = "Couldn't load your requests right now.";
  }
}

async function cancelRequest(id, button) {
  if (!window.confirm("Cancel this trade-in request?")) return;
  button.disabled = true;
  try {
    await authedFetch(`/api/trade-ins/${id}/cancel`, { method: "PATCH" });
    showMessage("Request cancelled.", "is-info");
  } catch (error) {
    showMessage(error.message, "is-danger");
  }
  loadRequests();
}

byId("tradein-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  byId("tradein-message").className = "notification is-hidden";

  const button = byId("tradein-submit");
  button.disabled = true; // stops double-clicks from sending two requests
  button.textContent = "Submitting…";

  try {
    await authedFetch("/api/trade-ins", {
      method: "POST",
      body: JSON.stringify({
        gameTitle: byId("game-title").value.trim(),
        console: byId("game-console").value,
        condition: byId("game-condition").value,
        notes: byId("game-notes").value.trim(),
        from: {
          name: byId("from-name").value.trim(),
          address: byId("from-address").value.trim(),
          city: byId("from-city").value.trim(),
          state: byId("from-state").value.trim(),
          zip: byId("from-zip").value.trim(),
        },
      }),
    });
    byId("tradein-form").reset();
    showMessage(
      "Request submitted! Mail your game to the address above and we'll review it.",
      "is-info",
    );
    loadRequests();
  } catch (error) {
    showMessage(error.message, "is-danger");
  }

  button.disabled = false;
  button.textContent = "Submit trade-in request";
});

async function init() {
  const session = await getSession();
  byId("tradein-status").textContent = "";
  if (!session) return show("tradein-login", true);

  byId("mail-address").textContent = CONFIG.TRADE_IN_ADDRESS;
  fillSelect("game-console", "Choose a console", CONFIG.TRADE_CONSOLES);
  fillSelect("game-condition", "Choose a condition", CONFIG.TRADE_CONDITIONS);
  show("tradein-body", true);
  loadRequests();
}

init();
