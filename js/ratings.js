// Star ratings: drawing stars, and filling in the average under product names.

// Five stars for a value like 4.5 (rounded to the nearest half star)
function starsEl(value) {
  const rounded = Math.round(Number(value) * 2) / 2;
  const wrap = el("span", "vault-stars");
  wrap.setAttribute("role", "img");
  wrap.setAttribute("aria-label", `${rounded} out of 5 stars`);

  for (let i = 1; i <= 5; i++) {
    let icon = "fa-regular fa-star";
    if (rounded >= i) icon = "fa-solid fa-star";
    else if (rounded >= i - 0.5) icon = "fa-solid fa-star-half-stroke";
    const star = el("i", icon);
    star.setAttribute("aria-hidden", "true");
    wrap.append(star);
  }
  return wrap;
}

// Looks inside a container for every .vault-rating line, asks the database
// for all their averages in ONE request, and fills them in.
// Products with no reviews stay hidden.
async function fillRatings(container) {
  const spots = [
    ...container.querySelectorAll(".vault-rating[data-product-id]"),
  ];
  const ids = [
    ...new Set(spots.map((spot) => Number(spot.dataset.productId))),
  ].slice(0, 100);
  if (!ids.length) return;

  const { data, error } = await vaultDb.rpc("get_rating_summaries", {
    p_ids: ids,
  });
  if (error) {
    console.error(error);
    return;
  }

  const summaries = new Map(data.map((row) => [row.product_id, row]));
  spots.forEach((spot) => {
    const summary = summaries.get(Number(spot.dataset.productId));
    if (!summary) {
      spot.hidden = true;
      return;
    }
    const average = Number(summary.average);
    spot.replaceChildren(
      starsEl(average),
      el(
        "span",
        "vault-rating-text",
        `${average.toFixed(1)} (${summary.review_count})`,
      ),
    );
    spot.hidden = false;
  });
}
