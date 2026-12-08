const CONFIG = {
  STORE_NAME: "The Vault",
  API_URL: ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://localhost:3000"
    : "https://the-vault-api-hm1l.onrender.com",
  HOME_PRODUCT_COUNT: 4,
  SUPABASE_URL: "https://ffhhyesncqjhtfrtmuqd.supabase.co",
  SUPABASE_KEY: "sb_publishable_xceBhzICWmB7Rt4hXX0Ftg_yVzo-VyX",
  BRANDS: ["Nintendo", "Sony", "Xbox", "Sega"],
  CATEGORIES: [
    { value: "game", label: "Games" },
    { value: "console", label: "Consoles" },
    { value: "accessory", label: "Accessories" },
  ],
  TRADE_CONSOLES: [
    "NES",
    "SNES",
    "N64",
    "GameCube",
    "Game Boy",
    "Game Boy Color",
    "Game Boy Advance",
    "PlayStation",
    "PlayStation 2",
    "Xbox",
    "Sega Genesis",
    "Sega Saturn",
    "Dreamcast",
  ],
  TRADE_CONDITIONS: ["Mint", "Good", "Fair", "Poor"],
  TRADE_IN_ADDRESS: "The Vault Trade-ins, 123 Example Street, City, ST 00000",
  TRADE_VALUES: {
    NES: { Mint: 15, Good: 10, Fair: 6, Poor: 3 },
    SNES: { Mint: 20, Good: 14, Fair: 9, Poor: 4 },
    N64: { Mint: 22, Good: 15, Fair: 10, Poor: 5 },
    GameCube: { Mint: 25, Good: 18, Fair: 12, Poor: 6 },
    "Game Boy": { Mint: 10, Good: 7, Fair: 4, Poor: 2 },
    "Game Boy Color": { Mint: 12, Good: 8, Fair: 5, Poor: 2 },
    "Game Boy Advance": { Mint: 18, Good: 12, Fair: 8, Poor: 4 },
    PlayStation: { Mint: 12, Good: 8, Fair: 5, Poor: 2 },
    "PlayStation 2": { Mint: 10, Good: 7, Fair: 4, Poor: 2 },
    Xbox: { Mint: 10, Good: 7, Fair: 4, Poor: 2 },
    "Sega Genesis": { Mint: 14, Good: 10, Fair: 6, Poor: 3 },
    "Sega Saturn": { Mint: 25, Good: 18, Fair: 12, Poor: 6 },
    Dreamcast: { Mint: 22, Good: 15, Fair: 10, Poor: 5 },
  },

  TURNSTILE_SITE_KEY: "0x4AAAAAAGlJmj41O2Mar0UU",
};

function tradeEstimate(consoleName, condition) {
  if (!Object.hasOwn(CONFIG.TRADE_VALUES, consoleName)) return null;
  const row = CONFIG.TRADE_VALUES[consoleName];
  return Object.hasOwn(row, condition) ? row[condition] : null;
}
