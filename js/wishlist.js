// Wishlist: the products a logged-in customer has saved (the heart buttons).
// The browser talks to Supabase directly. Row-level security guarantees
// each person can only see and change their own list.
let wishIds = null; // Set of saved product ids, or null until loaded
let wishLoading = null; // so we only ask the database once per page
const wishButtons = []; // every heart on the page: { button, id }

function loadWishIds() {
  if (!wishLoading) {
    wishLoading = (async () => {
      wishIds = new Set();
      try {
        const session = await getSession();
        if (!session) return wishIds; // logged out: nothing saved
        const { data, error } = await vaultDb
          .from("wishlist_items")
          .select("product_id");
        if (error) throw error;
        data.forEach((row) => wishIds.add(row.product_id));
      } catch (error) {
        console.error(error);
      }
      return wishIds;
    })();
  }
  return wishLoading;
}

// Saved: a solid heart on a filled button. Not saved: an outlined heart.
function paintHeart(entry) {
  const saved = wishIds ? wishIds.has(entry.id) : false;
  entry.button.classList.toggle("is-outlined", !saved);
  entry.button.setAttribute("aria-pressed", String(saved));
  entry.button.setAttribute(
    "aria-label",
    saved ? "Remove from wishlist" : "Save to wishlist",
  );
  const icon = entry.button.querySelector("i");
  if (icon)
    icon.className = saved ? "fa-solid fa-heart" : "fa-regular fa-heart";
}

async function toggleWish(entry) {
  const session = await getSession();
  if (!session) {
    location.href = "account.html"; // log in first
    return;
  }
  await loadWishIds();

  const id = entry.id;
  const wasSaved = wishIds.has(id);
  entry.button.disabled = true; // stops double-clicks

  try {
    if (wasSaved) {
      const { error } = await vaultDb
        .from("wishlist_items")
        .delete()
        .eq("product_id", id)
        .eq("user_id", session.user.id);
      if (error) throw error;
      wishIds.delete(id);
    } else {
      const { error } = await vaultDb
        .from("wishlist_items")
        .insert({ product_id: id });
      // 23505 = already saved (maybe in another tab), which is fine
      if (error && error.code !== "23505") throw error;
      wishIds.add(id);
    }
  } catch (error) {
    console.error(error);
    window.alert(
      "Couldn't update your wishlist. It can hold up to 30 products.",
    );
  }

  entry.button.disabled = false;
  wishButtons.filter((other) => other.id === id).forEach(paintHeart);
  window.dispatchEvent(
    new CustomEvent("wishlist-changed", {
      detail: { id, saved: wishIds.has(id) },
    }),
  );
}

// Called once for each heart button when a card or page is built
function wireHeart(button, productId) {
  const entry = { button, id: Number(productId) };
  wishButtons.push(entry);
  paintHeart(entry);
  button.addEventListener("click", () => toggleWish(entry));
  loadWishIds().then(() => paintHeart(entry));
}
