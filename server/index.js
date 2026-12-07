// Load the values from .env into process.env
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

// Stop immediately with a clear message if keys are missing
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_KEY in server/.env");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// The connection to your database
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY,
);

// Only these websites may call this API from a browser.
// Live Server runs on port 5500. Later we'll add your Netlify address.
const allowedOrigins = [
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  ...(process.env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim()),
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json()); // lets the server read JSON sent to it

// A simple "is the server alive?" check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// ---------- Product list: filters, search, sorting ----------
const BRANDS = ["Nintendo", "Sony", "Xbox", "Sega"];
const CATEGORIES = ["game", "console", "accessory"];

// The only sort orders we allow: [column, ascending?]
const SORTS = {
  name: [["name", true]],
  newest: [
    ["created_at", false],
    ["id", false],
  ],
  price_asc: [
    ["price", true],
    ["name", true],
  ],
  price_desc: [
    ["price", false],
    ["name", true],
  ],
};

// "Nintendo,Sega" -> ["Nintendo", "Sega"]. If an allow-list is given,
// anything not on it is dropped. Capped at 10 items of 40 characters.
function toList(value, allowed) {
  if (typeof value !== "string") return [];
  const items = value
    .split(",")
    .map((item) => item.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10);
  return allowed ? items.filter((item) => allowed.includes(item)) : items;
}

// Returns a valid price as a number, or null if it's missing or junk
function toPrice(value) {
  const number = Number(value);
  const valid = value !== undefined && value !== "" && Number.isFinite(number);
  return valid && number >= 0 ? number : null;
}

// Examples:
//   /api/products?brand=Sega,Nintendo&category=game
//   /api/products?min_price=10&max_price=30&sort=price_asc
//   /api/products?search=mario&in_stock=true
//   /api/products?sort=newest&limit=4
app.get("/api/products", async (req, res) => {
  const { search, sort, limit, in_stock } = req.query;
  const brands = toList(req.query.brand, BRANDS);
  const categories = toList(req.query.category, CATEGORIES);
  const consoles = toList(req.query.console);
  // ids=3,7,12 -> only those products (used by the cart)
  const ids =
    typeof req.query.ids === "string"
      ? req.query.ids
          .split(",")
          .map(Number)
          .filter(Number.isInteger)
          .slice(0, 30)
      : [];
  if (req.query.ids !== undefined && !ids.length) return res.json([]);
  const minPrice = toPrice(req.query.min_price);
  const maxPrice = toPrice(req.query.max_price);

  let query = supabase.from("products").select("*");

  if (brands.length) query = query.in("brand", brands);
  if (categories.length) query = query.in("category", categories);
  if (consoles.length) query = query.in("console", consoles);
  if (ids.length) query = query.in("id", ids);
  if (minPrice !== null) query = query.gte("price", minPrice);
  if (maxPrice !== null) query = query.lte("price", maxPrice);
  if (in_stock === "true") query = query.gt("stock", 0);
  if (typeof search === "string" && search.trim()) {
    query = query.ilike("name", `%${search.trim().slice(0, 50)}%`);
  }

  // Object.hasOwn stops odd values like "constructor" from slipping through
  const order = Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.name;
  order.forEach(([column, ascending]) => {
    query = query.order(column, { ascending });
  });

  // Only accept a whole number, and never more than 100
  const max = Number(limit);
  if (Number.isInteger(max) && max > 0) query = query.limit(Math.min(max, 100));

  const { data, error } = await query;

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load products." });
  }
  res.json(data);
});

// GET /api/products/5 -> one product
app.get("/api/products/:id", async (req, res) => {
  const id = Number(req.params.id);

  // Reject anything that isn't a whole number
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid product id." });
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load product." });
  }
  if (!data) {
    return res.status(404).json({ error: "Product not found." });
  }
  res.json(data);
});

// GET /api/consoles -> ["Dreamcast", "Game Boy Advance", ...] for the filter list
app.get("/api/consoles", async (req, res) => {
  const { data, error } = await supabase.from("products").select("console");

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Could not load consoles." });
  }
  const names = [...new Set(data.map((row) => row.console))].sort();
  res.json(names);
});

app.listen(PORT, () => {
  console.log(`The Vault API running at http://localhost:${PORT}`);
});
