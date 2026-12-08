// Builds the navbar on every page so the menu lives in one place.
// To add or rename a link, edit NAV_LINKS. Use "#" for pages that don't exist yet.
const NAV_LINKS = [
  { label: "Home", href: "index.html", side: "start" },
  { label: "Browse", href: "browse.html", side: "start" },
  { label: "Trade in", href: "trade-in.html", side: "start" },
  { label: "Wishlist", href: "wishlist.html", side: "end" },
  { label: "Cart", href: "cart.html", side: "end", badge: "cart-count" },
  { label: "Orders", href: "orders.html", side: "end" },
  {
    label: "Alerts",
    href: "notifications.html",
    side: "end",
    badge: "notif-count",
  },
];

// Which page are we on? (".html" is removed so it also works on Netlify)
const currentPage =
  location.pathname.split("/").pop().replace(".html", "") || "index";
// The product page highlights "Browse", since you arrive there from it
// Pages that highlight a different menu item
const activeKey =
  { product: "browse", checkout: "cart" }[currentPage] || currentPage;

// This HTML contains only our own fixed text, never user input,
// so it's safe to build as a string.
function navLink(link) {
  const isActive = link.href.replace(".html", "") === activeKey;
  const badge = link.badge
    ? ` <span id="${link.badge}" class="vault-badge" hidden>0</span>`
    : "";
  return `<a class="navbar-item${isActive ? " is-active" : ""}" href="${link.href}">${link.label}${badge}</a>`;
}

const startLinks = NAV_LINKS.filter((l) => l.side === "start")
  .map(navLink)
  .join("");
const endLinks = NAV_LINKS.filter((l) => l.side === "end")
  .map(navLink)
  .join("");

document.getElementById("site-nav").innerHTML = `
  <nav class="navbar is-fixed-top vault-topnav" aria-label="Main">
    <div class="navbar-brand">
      <a class="navbar-item vault-logo" href="index.html">${CONFIG.STORE_NAME}</a>
      <button class="navbar-burger" type="button" aria-label="Menu"
              aria-expanded="false" data-target="main-menu">
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
        <span aria-hidden="true"></span>
      </button>
    </div>
    <div id="main-menu" class="navbar-menu">
      <div class="navbar-start">${startLinks}</div>
      <div class="navbar-end">
        ${endLinks}
        <div class="navbar-item">
          <a class="button is-dark" href="account.html">Account</a>
        </div>
      </div>
    </div>
  </nav>`;

// Color-theme swatches (the function lives in js/theme.js)
if (typeof mountThemeToggle === "function") {
  mountThemeToggle(document.querySelector("#site-nav .navbar-end"));
}

// Opens and closes the mobile menu when the hamburger is tapped
const burger = document.querySelector(".navbar-burger");
const menu = document.getElementById("main-menu");
burger.addEventListener("click", () => {
  const isOpen = burger.classList.toggle("is-active");
  menu.classList.toggle("is-active", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
});

// ---------- Footer ----------
// Built here so every page gets the same one. This HTML contains only our
// own fixed text and settings, never user input, so it's safe as a string.
const footerBrandLinks = CONFIG.BRANDS.map(
  (brand) =>
    `<li><a href="browse.html?brand=${encodeURIComponent(brand)}">${brand}</a></li>`,
).join("");

const footer = document.createElement("footer");
footer.className = "vault-footer";
footer.innerHTML = `
  <div class="container">
    <div class="columns">
      <div class="column is-half">
        <p class="vault-footer-brand">${CONFIG.STORE_NAME}</p>
        <p>Vintage games, consoles, and accessories, up to the sixth generation.</p>
      </div>
      <div class="column">
        <p class="vault-footer-heading">Shop</p>
        <ul>${footerBrandLinks}</ul>
      </div>
      <div class="column">
        <p class="vault-footer-heading">Help</p>
        <ul>
          <li><a href="trade-in.html">Trade in</a></li>
          <li><a href="orders.html">Orders</a></li>
          <li><a href="wishlist.html">Wishlist</a></li>
          <li><a href="account.html">Account</a></li>
        </ul>
      </div>
    </div>
    <p class="vault-footer-small">
      © ${new Date().getFullYear()} ${CONFIG.STORE_NAME}. A student project.
      Demo store: no real payments are made.
      Not affiliated with Nintendo, Sony, Microsoft, or Sega.
    </p>
  </div>`;
document.body.append(footer);
