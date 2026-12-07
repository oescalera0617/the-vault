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
};
