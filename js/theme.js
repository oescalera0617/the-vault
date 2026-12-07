// Brand themes. The colors live in css/variables.css (one source of truth);
// this file only switches the theme on and redraws the browser-tab icon.
const THEME_BRANDS = ["Nintendo", "Sony", "Xbox", "Sega"];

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

// applyBrandTheme("Nintendo") turns the theme on. Anything else turns it off.
function applyBrandTheme(brand) {
  const root = document.documentElement;
  if (THEME_BRANDS.includes(brand)) root.dataset.brand = brand;
  else delete root.dataset.brand;
  updateFavicon();
}

updateFavicon(); // the default tab icon on every page
