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
  process.env.ALLOWED_ORIGIN,
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json()); // lets the server read JSON sent to it

// A simple "is the server alive?" check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// GET /api/products                    -> all products, A to Z
// GET /api/products?sort=newest&limit=4 -> the 4 most recently added
// GET /api/products?brand=Sega         -> only Sega
// GET /api/products?search=mario       -> names containing "mario"
app.get("/api/products", async (req, res) => {
  const { search, brand, limit, sort } = req.query;

  let query = supabase.from("products").select("*");

  if (sort === "newest") {
    // Newest first; id breaks ties between products added together
    query = query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    query = query.order("name");
  }

  if (brand) query = query.eq("brand", String(brand));
  if (search) query = query.ilike("name", `%${String(search).slice(0, 50)}%`);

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

app.listen(PORT, () => {
  console.log(`The Vault API running at http://localhost:${PORT}`);
});
