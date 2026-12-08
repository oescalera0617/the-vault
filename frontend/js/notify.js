// Keeps the unread count in the navbar current.
// Wrapped in a function so its names can't clash with page scripts.
(function () {
  const badge = document.getElementById("notif-count");
  if (!badge) return;

  async function refreshBadge() {
    try {
      const session = await getSession();
      if (!session) {
        badge.hidden = true;
        return;
      }
      // Row-level security means this only counts YOUR notifications
      const { count, error } = await vaultDb
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);
      if (error) throw error;

      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = !count;
    } catch (error) {
      console.error(error);
      badge.hidden = true;
    }
  }

  refreshBadge();
  vaultDb.auth.onAuthStateChange(() => setTimeout(refreshBadge, 0)); // login and logout
  setInterval(() => {
    if (!document.hidden) refreshBadge(); // check again every minute
  }, 60000);
  window.addEventListener("notifications-changed", refreshBadge);
})();
