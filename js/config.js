const CONFIG = {
  STORE_NAME: "The Vault",
  API_URL: ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "http://localhost:3000"
    : "https://the-vault-api-hm1l.onrender.com/api/products",
  HOME_PRODUCT_COUNT: 4,
  SUPABASE_URL: "https://ffhhyesncqjhtfrtmuqd.supabase.co",
  SUPABASE_KEY: "sb_publishable_xceBhzICWmB7Rt4hXX0Ftg_yVzo-VyX",
  BRANDS: ["Nintendo", "Sony", "Xbox", "Sega"],
  CATEGORIES: [
    { value: "game", label: "Games" },
    { value: "console", label: "Consoles" },
    { value: "accessory", label: "Accessories" },
  ],
};
