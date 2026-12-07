// Reviews on the product page. Everyone can read them; only customers who
// bought the product can write one (the database enforces that rule).
{
  const byId = globalThis.byId ?? ((id) => document.getElementById(id));

  const productId = new URLSearchParams(location.search).get("id");
  const validId = /^\d+$/.test(productId || "");
  const MAX_REVIEW_LENGTH = 1000;

  let myReview = null; // { rating, body } once loaded, or null if none written yet

  function setMessage(text) {
    byId("review-message").textContent = text;
  }

  // ---------- The summary and the list ----------
  async function loadSummary() {
    const { data, error } = await vaultDb.rpc("get_rating_summaries", {
      p_ids: [Number(productId)],
    });
    if (error) {
      console.error(error);
      return;
    }
    const summary = data[0];
    if (!summary) return byId("review-summary").replaceChildren();

    const average = Number(summary.average);
    const box = el("div", "vault-review-summary");
    box.append(
      el("span", "vault-review-average", average.toFixed(1)),
      starsEl(average),
      el(
        "span",
        "vault-rating-text",
        `${summary.review_count} ${summary.review_count === 1 ? "review" : "reviews"}`,
      ),
    );
    byId("review-summary").replaceChildren(box);
  }

  function makeReviewCard(review) {
    const card = el("article", "vault-order");

    const head = el("div", "vault-review-head");
    head.append(
      starsEl(review.rating),
      el(
        "span",
        "vault-order-date",
        new Date(review.created_at).toLocaleDateString(),
      ),
    );
    card.append(head);

    // textContent keeps anything a customer typed as plain text, never HTML
    if (review.body) card.append(el("p", "vault-review-body", review.body));
    card.append(
      el("p", "vault-order-date", `${review.reviewer} · Verified buyer`),
    );
    return card;
  }

  async function loadList() {
    const { data, error } = await vaultDb.rpc("get_product_reviews", {
      p_product_id: Number(productId),
    });
    if (error) {
      console.error(error);
      return setMessage("Couldn't load reviews right now.");
    }
    setMessage(data.length ? "" : "No reviews yet.");
    byId("review-list").replaceChildren(...data.map(makeReviewCard));
  }

  // ---------- The form ----------
  function starInputs() {
    // Listed 5 to 1 on purpose: the page shows them 1 to 5 using CSS
    return [5, 4, 3, 2, 1]
      .map(
        (n) =>
          `<input type="radio" name="rating" id="star-${n}" value="${n}" required>` +
          `<label for="star-${n}"><i class="fa-solid fa-star" aria-hidden="true"></i>` +
          `<span class="is-sr-only">${n} ${n === 1 ? "star" : "stars"}</span></label>`,
      )
      .join("");
  }

  function showFormMessage(text, type) {
    const box = byId("review-form-note");
    box.textContent = text;
    box.className = `notification ${type}`;
  }

  function renderForm() {
    // Static markup only. The customer's own text is added through .value below.
    byId("review-form-area").innerHTML = `
    <form id="review-form" class="vault-form vault-review-form">
      <div id="review-form-note" class="notification is-hidden"></div>
      <fieldset class="vault-star-input">
        <legend>Your rating</legend>
        <div class="vault-star-row">${starInputs()}</div>
      </fieldset>
      <div class="field">
        <label class="label" for="review-body">Your review (optional)</label>
        <textarea class="textarea" id="review-body" maxlength="${MAX_REVIEW_LENGTH}" rows="3"></textarea>
      </div>
      <div class="vault-review-row">
        <button id="review-submit" class="button is-dark" type="submit"></button>
        <button id="review-delete" class="button is-dark is-outlined is-hidden" type="button">Delete my review</button>
      </div>
    </form>`;

    const form = byId("review-form");
    byId("review-submit").textContent = myReview
      ? "Save changes"
      : "Post review";

    if (myReview) {
      form.querySelector(
        `input[name="rating"][value="${myReview.rating}"]`,
      ).checked = true;
      byId("review-body").value = myReview.body || "";
      byId("review-delete").classList.remove("is-hidden");
    }

    form.addEventListener("submit", submitReview);
    byId("review-delete").addEventListener("click", deleteReview);
  }

  async function submitReview(event) {
    event.preventDefault();
    const chosen = document.querySelector('input[name="rating"]:checked');
    if (!chosen)
      return showFormMessage("Please choose a star rating.", "is-danger");

    const rating = Number(chosen.value);
    const body = byId("review-body").value.trim();
    const button = byId("review-submit");
    button.disabled = true; // stops double-clicks

    try {
      const session = await getSession();
      if (!session) throw new Error("Please log in again.");

      let result;
      if (myReview) {
        result = await vaultDb
          .from("reviews")
          .update({ rating, body: body || null })
          .eq("product_id", Number(productId))
          .eq("user_id", session.user.id);
      } else {
        result = await vaultDb
          .from("reviews")
          .insert({
            product_id: Number(productId),
            rating,
            body: body || null,
          });
      }

      if (result.error) {
        console.error(result.error);
        // 42501 = blocked by a security rule: you haven't bought this product
        throw new Error(
          result.error.code === "42501"
            ? "Only customers who bought this product can review it."
            : "Couldn't save your review.",
        );
      }
      myReview = { rating, body };
      await refresh();
    } catch (error) {
      showFormMessage(error.message, "is-danger");
      button.disabled = false;
    }
  }

  async function deleteReview() {
    if (!window.confirm("Delete your review?")) return;
    try {
      const session = await getSession();
      const { error } = await vaultDb
        .from("reviews")
        .delete()
        .eq("product_id", Number(productId))
        .eq("user_id", session.user.id);
      if (error) throw error;
      myReview = null;
      await refresh();
    } catch (error) {
      console.error(error);
      showFormMessage("Couldn't delete your review.", "is-danger");
    }
  }

  // Decides what the customer sees where the form goes
  async function setupFormArea() {
    const area = byId("review-form-area");
    const session = await getSession();

    if (!session) {
      area.innerHTML = `<div class="vault-callout"><p>Only customers who bought this product can review it.</p><a class="button is-dark" href="account.html">Log in</a></div>`;
      return;
    }

    const { data: bought, error } = await vaultDb.rpc("has_purchased", {
      p_product_id: Number(productId),
    });
    if (error) {
      console.error(error);
      area.replaceChildren();
      return;
    }
    if (!bought) {
      area.innerHTML = `<div class="vault-callout"><p>Only customers who bought this product can review it.</p></div>`;
      return;
    }

    const { data } = await vaultDb
      .from("reviews")
      .select("rating, body")
      .eq("product_id", Number(productId))
      .eq("user_id", session.user.id)
      .maybeSingle();
    myReview = data || null;
    renderForm();
  }

  // Redraws everything after a change, including the stars near the title
  async function refresh() {
    await Promise.all([loadSummary(), loadList(), setupFormArea()]);
    if (typeof fillRatings === "function") fillRatings(byId("product-detail"));
  }

  if (validId) {
    refresh();
    vaultDb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT")
        setTimeout(refresh, 0);
    });
  } else {
    byId("reviews").hidden = true;
  }
}
