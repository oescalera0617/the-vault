const byId = (id) => document.getElementById(id);
const show = (id, visible) => byId(id).classList.toggle("is-hidden", !visible);

function showMessage(text, type) {
  const box = byId("staff-message");
  box.textContent = text;
  box.className = `notification ${type}`;
}

// One "Label: value" row. textContent keeps customer-typed text as plain text.
function detailRow(label, value) {
  const row = el("div");
  row.append(el("dt", "", label), el("dd", "", value));
  return row;
}

function makeReviewForm(id, suggested) {
  const form = el("div", "vault-review");

  const credit = document.createElement("input");
  credit.className = "input";
  credit.type = "number";
  credit.min = "0.01";
  credit.max = "500";
  credit.step = "0.01";
  credit.placeholder = "Credit amount ($)";
  credit.setAttribute("aria-label", "Credit amount in dollars");
  if (suggested !== null) credit.value = suggested.toFixed(2);
  const accept = el("button", "button is-dark", "Accept");
  accept.type = "button";
  const acceptRow = el("div", "vault-review-row");
  acceptRow.append(credit, accept);

  const reason = document.createElement("input");
  reason.className = "input";
  reason.type = "text";
  reason.maxLength = 300;
  reason.placeholder = "Reason for rejecting";
  reason.setAttribute("aria-label", "Reason for rejecting");
  const reject = el("button", "button is-dark is-outlined", "Reject");
  reject.type = "button";
  const rejectRow = el("div", "vault-review-row");
  rejectRow.append(reason, reject);

  accept.addEventListener("click", () =>
    submitReview(id, "accepted", credit.value, "", form),
  );
  reject.addEventListener("click", () =>
    submitReview(id, "rejected", "", reason.value, form),
  );

  form.append(acceptRow, rejectRow);
  return form;
}

function makeReviewCard(request) {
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

  const customer =
    (request.profiles && request.profiles.display_name) || "Unknown";
  const estimate = tradeEstimate(request.console, request.condition);
  const details = el("dl", "vault-detail-list");
  details.append(
    detailRow("Customer", customer),
    detailRow("Notes", request.notes || "None"),
    detailRow("Estimate", estimate === null ? "No estimate" : money(estimate)),
    detailRow(
      "Package from",
      `${request.from_name}, ${request.from_address}, ${request.from_city}, ${request.from_state} ${request.from_zip}`,
    ),
  );
  card.append(head, details);

  if (request.status === "accepted") {
    card.append(
      el(
        "p",
        "vault-note",
        `Accepted: ${money(request.credit_amount)} added to the customer's credit.`,
      ),
    );
  }
  if (request.status === "rejected") {
    card.append(
      el(
        "p",
        "vault-note",
        `Rejected. Reason: ${request.reject_reason || "none given"}`,
      ),
    );
  }
  if (request.status === "pending")
    card.append(makeReviewForm(request.id, estimate));
  return card;
}

async function submitReview(id, decision, credit, reason, form) {
  const buttons = form.querySelectorAll("button");
  buttons.forEach((button) => (button.disabled = true)); // no double-clicks
  byId("staff-message").className = "notification is-hidden";

  try {
    await authedFetch(`/api/staff/trade-ins/${id}/review`, {
      method: "POST",
      body: JSON.stringify({ decision, credit, reason }),
    });
    showMessage(
      decision === "accepted"
        ? "Accepted. The credit was added to the customer's account."
        : "Rejected.",
      "is-info",
    );
    loadList();
  } catch (error) {
    showMessage(error.message, "is-danger");
    buttons.forEach((button) => (button.disabled = false));
  }
}

async function loadList() {
  const status = byId("staff-status");
  status.textContent = "Loading…";

  try {
    const filter = byId("status-filter").value;
    const list = await authedFetch(
      `/api/staff/trade-ins?status=${encodeURIComponent(filter)}`,
    );
    byId("staff-count").textContent =
      `${list.length} ${list.length === 1 ? "trade-in" : "trade-ins"}`;
    status.textContent = list.length ? "" : "Nothing here.";
    byId("staff-list").replaceChildren(...list.map(makeReviewCard));
  } catch (error) {
    if (error.status === 403) {
      show("staff-body", false);
      status.textContent = "This page is for staff only.";
      return;
    }
    console.error(error);
    status.textContent = "Couldn't load trade-ins right now.";
  }
}

byId("status-filter").addEventListener("change", loadList);

async function init() {
  const session = await getSession();
  if (!session) {
    byId("staff-status").textContent = "";
    return show("staff-login", true);
  }
  show("staff-body", true);
  loadList();
}

init();
