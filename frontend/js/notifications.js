const byId = (id) => document.getElementById(id);

function makeNotification(item) {
  const card = el(
    "article",
    item.read_at ? "vault-order" : "vault-order is-new",
  );
  card.append(el("p", "", item.message));
  card.append(
    el("p", "vault-order-date", new Date(item.created_at).toLocaleString()),
  );

  // Only our own pages are allowed as links, e.g. "trade-in.html"
  if (item.link && /^[a-z-]+\.html(\?id=\d+)?$/.test(item.link)) {
    const view = el("a", "button is-dark is-outlined is-small mt-3", "View");
    view.href = item.link;
    card.append(view);
  }
  return card;
}

async function loadNotifications() {
  const status = byId("notif-status");
  const { data, error } = await vaultDb
    .from("notifications")
    .select("id, message, link, read_at, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    status.textContent = "Couldn't load your alerts right now.";
    return;
  }
  status.textContent = data.length ? "" : "No alerts yet.";
  byId("mark-all").hidden = !data.some((item) => !item.read_at);
  byId("notif-list").replaceChildren(...data.map(makeNotification));
}

byId("mark-all").addEventListener("click", async () => {
  const button = byId("mark-all");
  button.disabled = true;
  const { error } = await vaultDb
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);

  if (error) console.error(error);
  button.disabled = false;
  window.dispatchEvent(new Event("notifications-changed")); // refreshes the navbar badge
  loadNotifications();
});

async function init() {
  const session = await getSession();
  byId("notif-status").textContent = "";
  if (!session) return byId("notif-login").classList.remove("is-hidden");
  byId("notif-body").classList.remove("is-hidden");
  byId("notif-status").textContent = "Loading…";
  loadNotifications();
}

init();
