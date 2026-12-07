// Small helper: make an element, optionally with a class and text.
// textContent treats text as plain text (never as HTML), which
// protects the page from malicious data.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Placeholder icons until real product photos exist
const CATEGORY_ICONS = { game: "💿", console: "🎮", accessory: "🕹️" };

// "Sold out" / "Only 2 left" / "In stock"
function stockLabel(stock) {
  if (stock <= 0) return "Sold out";
  if (stock <= 3) return `Only ${stock} left`;
  return "In stock";
}

// Formats a number as money: 29.99 -> "$29.99"
function money(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

// The image tile: the product photo if it has one, otherwise the emoji icon
function makeProductArt(product, className) {
  const art = el("div", className);
  if (product.image_url) {
    const img = document.createElement("img");
    img.src = product.image_url;
    img.alt = product.name;
    img.loading = "lazy";
    art.append(img);
  } else {
    art.textContent = CATEGORY_ICONS[product.category] || "🎮";
  }
  return art;
}

// Makes an "Add to cart" button actually add the product
function wireAddButton(button, product) {
  const label = button.textContent;
  let timer;
  button.addEventListener("click", () => {
    const added = addToCart(Number(product.id), Number(product.stock));
    button.textContent = added ? "Added ✓" : "Max in cart";
    clearTimeout(timer);
    timer = setTimeout(() => (button.textContent = label), 1200);
  });
}

function makeProductCard(
  product,
  columnClass = "column is-half-mobile is-one-quarter-tablet",
) {
  const column = el("div", columnClass);
  column.dataset.productId = product.id; // lets the wishlist page find this card
  const card = el("article", "vault-product");
  card.dataset.brand = product.brand;

  const stock = Number(product.stock);
  const soldOut = stock <= 0;
  const url = `product.html?id=${encodeURIComponent(product.id)}`;

  // Image tile (a link to the product page), with the heart in its corner
  const media = el("div", "vault-product-media");
  const artLink = el("a", "vault-product-art-link");
  artLink.href = url;
  artLink.setAttribute("aria-label", `View ${product.name}`);
  artLink.append(makeProductArt(product, "vault-product-art"));

  const heart = el("button", "button is-dark is-outlined vault-heart");
  heart.type = "button";
  heart.setAttribute("aria-label", "Save to wishlist");
  const heartIcon = el("i", "fa-solid fa-heart");
  heartIcon.setAttribute("aria-hidden", "true");
  heart.append(heartIcon);
  wireHeart(heart, product.id);
  media.append(artLink, heart);

  const name = el("h3", "vault-product-name");
  const nameLink = el("a", "", product.name);
  nameLink.href = url;
  nameLink.title = product.name; // full name on hover if it's cut off
  name.append(nameLink);

  const row = el("div", "vault-product-row");
  const availability = el("span", "vault-product-stock", stockLabel(stock));
  if (soldOut) availability.classList.add("is-soldout");
  row.append(
    el("span", "vault-product-price", money(product.price)),
    availability,
  );

  // Placeholder until the cart exists
  const addButton = el(
    "button",
    "button is-dark is-fullwidth vault-add",
    soldOut ? "Sold out" : "Add to cart",
  );
  addButton.type = "button";
  addButton.disabled = soldOut;
  addButton.dataset.productId = product.id;
  if (!soldOut) wireAddButton(addButton, product);

  const ratingLine = el("p", "vault-rating");
  ratingLine.dataset.productId = product.id;
  ratingLine.hidden = true; // stays hidden until a rating loads

  card.append(
    media,
    el("span", "vault-tag", product.brand),
    name,
    el("p", "vault-product-meta", `${product.console} · ${product.condition}`),
    ratingLine,
    row,
    addButton,
  );

  column.append(card);
  return column;
}

async function loadProducts() {
  const grid = document.getElementById("product-grid");
  const status = document.getElementById("product-status");
  if (!grid) return; // this page has no product grid

  try {
    const response = await fetch(
      `${CONFIG.API_URL}/api/products?sort=newest&limit=${CONFIG.HOME_PRODUCT_COUNT}`,
    );
    if (!response.ok) throw new Error(`Server answered ${response.status}`);

    const products = await response.json();
    status.textContent = "";
    products.forEach((product) => grid.append(makeProductCard(product)));
    fillRatings(grid);
  } catch (error) {
    console.error(error);
    status.textContent =
      "Couldn't load products right now. Is the server running?";
  }
}

loadProducts();
