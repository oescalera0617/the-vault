// Shopping cart, stored in this browser only (localStorage).
// We keep ids and quantities, never prices: prices come fresh from the
// server, and the server re-checks everything at checkout.
const CART_KEY = "vault-cart";
const MAX_PER_ITEM = 10;
const MAX_LINES = 20;

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (item) =>
          item &&
          Number.isInteger(item.id) &&
          Number.isInteger(item.qty) &&
          item.qty > 0,
      )
      .slice(0, MAX_LINES)
      .map((item) => ({ id: item.id, qty: Math.min(item.qty, MAX_PER_ITEM) }));
  } catch (error) {
    return []; // storage blocked or corrupted: act like an empty cart
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    console.error(error);
  }
  updateCartBadge();
}

// Adds one. Returns false if the item is already at its limit.
function addToCart(id, stock) {
  const cart = readCart();
  const limit = Math.min(MAX_PER_ITEM, stock);
  const line = cart.find((item) => item.id === id);

  if (line) {
    if (line.qty >= limit) return false;
    line.qty += 1;
  } else {
    if (limit < 1 || cart.length >= MAX_LINES) return false;
    cart.push({ id, qty: 1 });
  }
  saveCart(cart);
  return true;
}

// Sets an item's quantity in place (so it keeps its spot in the list).
// A quantity of 0 or less removes it.
function setCartQty(id, qty) {
  let cart = readCart();
  const line = cart.find((item) => item.id === id);

  if (qty <= 0) {
    cart = cart.filter((item) => item.id !== id);
  } else if (line) {
    line.qty = Math.min(qty, MAX_PER_ITEM);
  } else {
    cart.push({ id, qty: Math.min(qty, MAX_PER_ITEM) });
  }
  saveCart(cart);
}

function clearCart() {
  saveCart([]);
}

function cartCount() {
  return readCart().reduce((total, item) => total + item.qty, 0);
}

// Money in whole cents avoids rounding bugs like 0.1 + 0.2
const toCents = (amount) => Math.round(Number(amount) * 100);
const fromCents = (cents) => `$${(cents / 100).toFixed(2)}`;

// The little number next to "Cart" in the navbar
function updateCartBadge() {
  const badge = document.getElementById("cart-count");
  if (!badge) return;
  const count = cartCount();
  badge.textContent = count;
  badge.hidden = count === 0;
}

window.addEventListener("storage", updateCartBadge); // other tabs
updateCartBadge();
