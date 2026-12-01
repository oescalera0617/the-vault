const CONFIG = {
  STORE_NAME: "The Vault",
  API_URL: "http://localhost:3000",
  HOME_PRODUCT_COUNT: 4,
  // Safe to be public: row-level security protects the data.
  // NEVER put the secret / service_role key here.
  SUPABASE_URL: "https://ffhhyesncqjhtfrtmuqd.supabase.co",
  SUPABASE_KEY: "sb_publishable_xceBhzICWmB7Rt4hXX0Ftg_yVzo-VyX",
  BRANDS: ["Nintendo", "Sony", "Xbox", "Sega"],
  CATEGORIES: [
    { value: "game", label: "Games" },
    { value: "console", label: "Consoles" },
    { value: "accessory", label: "Accessories" },
  ],
};
