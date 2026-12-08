// Themes: the preset color schemes (the toggle) and the brand colors.
// The actual colors live in css/variables.css. This file switches them on,
// redraws the browser-tab icon, and builds the toggle in the navbar.
const THEME_BRANDS = ["Nintendo", "Sony", "Xbox", "Sega"];

// To add a preset: add it here, add a block to css/variables.css, and a swatch rule to css/components.css
const THEME_CHOICES = [
  { id: "classic", label: "Classic" },
  { id: "dark", label: "Dark" },
  { id: "cream", label: "Cream" },
];
const THEME_STORAGE_KEY = "vault-theme";

// The saved choice, or "classic". Storage can be blocked, so it's wrapped in try/catch.
function savedTheme() {
  try {
    const id = localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_CHOICES.some((choice) => choice.id === id) ? id : "classic";
  } catch (error) {
    return "classic";
  }
}

let currentTheme = savedTheme();
let currentBrand = null; // set by product.js and browse.js

function cssVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

// Draws a small rounded square with a "V" in the current theme colors.
// (A placeholder until you have a real logo.)
function updateFavicon() {
  const bg = cssVar("--vault-bg");
  const fg = cssVar("--vault-on-bg");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${bg}"/>` +
    `<text x="32" y="47" font-size="42" font-weight="700" text-anchor="middle" ` +
    `font-family="Georgia, serif" fill="${fg}">V</text></svg>`;

  let icon = document.querySelector('link[rel="icon"]');
  if (!icon) {
    icon = document.createElement("link");
    icon.rel = "icon";
    document.head.append(icon);
  }
  icon.type = "image/svg+xml";
  icon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;

  // Colors the browser bar on phones, too
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = bg;
}

// Puts the right attributes on <html>, then refreshes everything that depends on them.
// Brand colors only show in the Classic theme.
function renderTheme() {
  const root = document.documentElement;

  if (currentTheme === "classic") delete root.dataset.vaultTheme;
  else root.dataset.vaultTheme = currentTheme;

  if (currentTheme === "classic" && currentBrand)
    root.dataset.brand = currentBrand;
  else delete root.dataset.brand;

  updateFavicon();
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.themeChoice === currentTheme),
    );
  });
}

// applyBrandTheme("Nintendo") remembers the brand. Anything else clears it.
function applyBrandTheme(brand) {
  currentBrand = THEME_BRANDS.includes(brand) ? brand : null;
  renderTheme();
}

function setTheme(id) {
  if (!THEME_CHOICES.some((choice) => choice.id === id)) return;
  currentTheme = id;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch (error) {
    console.error(error); // the theme still changes, it just won't be remembered
  }
  renderTheme();
}

// Builds the swatch buttons inside a container (js/layout.js calls this)
function mountThemeToggle(container) {
  if (!container) return;

  const group = document.createElement("div");
  group.className = "vault-themes";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Color theme");

  THEME_CHOICES.forEach(({ id, label }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "vault-swatch";
    button.dataset.themeChoice = id;
    button.title = `${label} theme`;
    button.setAttribute("aria-label", `${label} theme`);
    button.setAttribute("aria-pressed", String(id === currentTheme));
    button.addEventListener("click", () => setTheme(id));
    group.append(button);
  });

  const item = document.createElement("div");
  item.className = "navbar-item";
  item.append(group);
  container.append(item);
}

// Keeps other open tabs in step when the theme changes in one of them
window.addEventListener("storage", (event) => {
  if (event.key !== THEME_STORAGE_KEY) return;
  currentTheme = savedTheme();
  renderTheme();
});

renderTheme(); // applies the saved theme as early as possible
