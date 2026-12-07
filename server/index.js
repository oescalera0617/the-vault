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

// Checks the login token the browser sends. Supabase verifies it, so a
// forged or expired token is rejected. req.db then acts AS THAT USER,
// so the database's row-level security rules still apply.
async function requireUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Please log in." });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ error: "Please log in again." });
    }

    req.user = data.user;
    req.db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Something went wrong." });
  }
}

// ---------- Trade-ins ----------
// These two lists must match CONFIG.TRADE_CONSOLES and TRADE_CONDITIONS in js/config.js
const TRADE_CONSOLES = [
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
];
const TRADE_CONDITIONS = ["Mint", "Good", "Fair", "Poor"];
const TRADE_STATUSES = ["pending", "accepted", "rejected", "cancelled"];

// Returns the trimmed text if it's 1 to max characters, otherwise null
function cleanText(value, max) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= 1 && text.length <= max ? text : null;
}

// Staff-only routes: runs after requireUser. Asks the database for the
// caller's role (as the caller, so row-level security still applies).
async function requireEmployee(req, res, next) {
  const { data, error } = await req.db
    .from("profiles")
    .select("role")
    .eq("id", req.user.id)
    .maybeSingle();

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Something went wrong." });
  }
  if (!data || data.role !== "employee") {
    return res.status(403).json({ error: "Staff only." });
  }
  next();
}

// POST /api/trade-ins -> a customer submits a request
app.post("/api/trade-ins", requireUser, async (req, res) => {
  const body = req.body || {};
  const from = body.from || {};

  const row = {
    game_title: cleanText(body.gameTitle, 120),
    console: TRADE_CONSOLES.includes(body.console) ? body.console : null,
    condition: TRADE_CONDITIONS.includes(body.condition)
      ? body.condition
      : null,
    from_name: cleanText(from.name, 100),
    from_address: cleanText(from.address, 150),
    from_city: cleanText(from.city, 100),
    from_state: cleanText(from.state, 50),
    from_zip: cleanText(from.zip, 20),
  };
  if (Object.values(row).some((value) => value === null)) {
    return res
      .status(400)
      .json({ error: "Please fill in every required field." });
  }

  // Notes are optional
  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notes.length > 500) {
    return res
      .status(400)
      .json({ error: "Notes can be up to 500 characters." });
  }
  row.notes = notes || null;

  const { data, error } = await req.db
    .from("trade_ins")
    .insert(row)
    .select("id")
    .single();

  if (error) {
    console.error(error); // full details stay in YOUR terminal
    // 42501 = blocked by a security rule, most often the 5-pending limit
    if (error.code === "42501") {
      return res.status(429).json({
        error:
          "You can have up to 5 pending trade-ins. Wait for a review or cancel one.",
      });
    }
    return res.status(500).json({ error: "Couldn't submit your trade-in." });
  }
  res.status(201).json({ id: data.id });
});

// GET /api/trade-ins -> the logged-in customer's own requests, newest first
app.get("/api/trade-ins", requireUser, async (req, res) => {
  const { data, error } = await req.db
    .from("trade_ins")
    .select(
      "id, game_title, console, condition, notes, status, credit_amount, reject_reason, created_at",
    )
    .eq("user_id", req.user.id) // employees can see everyone's, so we filter explicitly
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Couldn't load your trade-ins." });
  }
  res.json(data);
});

// PATCH /api/trade-ins/5/cancel -> a customer cancels their own pending request
app.patch("/api/trade-ins/:id/cancel", requireUser, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id))
    return res.status(400).json({ error: "Invalid request id." });

  const { data, error } = await req.db
    .from("trade_ins")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("user_id", req.user.id)
    .eq("status", "pending")
    .select("id");

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Couldn't cancel that request." });
  }
  if (!data || data.length === 0) {
    return res
      .status(409)
      .json({ error: "This trade-in can't be cancelled anymore." });
  }
  res.json({ ok: true });
});

// GET /api/staff/trade-ins?status=pending -> staff see everyone's requests
app.get(
  "/api/staff/trade-ins",
  requireUser,
  requireEmployee,
  async (req, res) => {
    const status = req.query.status;

    let query = req.db.from("trade_ins").select("*, profiles(display_name)");
    if (TRADE_STATUSES.includes(status)) query = query.eq("status", status);

    // Oldest first for the pending queue (first come, first served)
    const oldestFirst = status === "pending";
    query = query
      .order("created_at", { ascending: oldestFirst })
      .order("id", { ascending: oldestFirst })
      .limit(100);

    const { data, error } = await query;
    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Couldn't load trade-ins." });
    }
    res.json(data);
  },
);

// POST /api/staff/trade-ins/5/review -> accept (with credit) or reject (with reason)
app.post(
  "/api/staff/trade-ins/:id/review",
  requireUser,
  requireEmployee,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(400).json({ error: "Invalid request id." });

    const { decision, credit, reason } = req.body || {};
    if (!["accepted", "rejected"].includes(decision)) {
      return res.status(400).json({ error: "Choose accept or reject." });
    }

    let creditAmount = null;
    let cleanReason = null;
    if (decision === "accepted") {
      creditAmount = Number(credit);
      if (
        !Number.isFinite(creditAmount) ||
        creditAmount <= 0 ||
        creditAmount > 500
      ) {
        return res
          .status(400)
          .json({ error: "Enter a credit amount between $0.01 and $500.00." });
      }
    } else {
      cleanReason = cleanText(reason, 300);
      if (!cleanReason) {
        return res
          .status(400)
          .json({ error: "Please give a reason (up to 300 characters)." });
      }
    }

    // The database function does the real work and double-checks everything
    const { error } = await req.db.rpc("review_trade_in", {
      p_id: id,
      p_decision: decision,
      p_credit: creditAmount,
      p_reason: cleanReason,
    });

    if (error) {
      // P0001 = a message we wrote ourselves in the function, safe to show
      if (error.code === "P0001")
        return res.status(400).json({ error: error.message });
      console.error(error);
      return res.status(500).json({ error: "Couldn't save your decision." });
    }
    res.json({ ok: true });
  },
);

// ---------- Staff: product management (create, update, delete) ----------

// Turns "12.5" or 12.5 into a number, and anything else into NaN
function toNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
}

// Checks and cleans the fields sent by the staff form.
// Returns { row } when everything is valid, or { error } with a message.
function parseProduct(body) {
  const b = body || {};

  const name = cleanText(b.name, 120);
  const consoleName = cleanText(b.console, 60);
  if (!name || !consoleName) return { error: "Name and console are required." };
  if (!BRANDS.includes(b.brand)) return { error: "Choose a brand." };
  if (!CATEGORIES.includes(b.category)) return { error: "Choose a type." };
  if (!TRADE_CONDITIONS.includes(b.condition))
    return { error: "Choose a condition." };

  const price = toNumber(b.price);
  if (!Number.isFinite(price) || price < 0 || price > 10000) {
    return { error: "Enter a price between $0 and $10,000." };
  }
  const stock = toNumber(b.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 999) {
    return { error: "Stock must be a whole number from 0 to 999." };
  }

  const description =
    typeof b.description === "string" ? b.description.trim() : "";
  if (description.length > 1000) {
    return { error: "The description can be up to 1000 characters." };
  }

  // Optional. Only our own files (assets/...) or secure links are allowed.
  const imageUrl = typeof b.imageUrl === "string" ? b.imageUrl.trim() : "";
  if (
    imageUrl &&
    (imageUrl.length > 300 ||
      /\s/.test(imageUrl) ||
      !/^(assets\/|https:\/\/)/.test(imageUrl))
  ) {
    return {
      error:
        "The image must be a path starting with assets/ or a link starting with https://.",
    };
  }

  return {
    row: {
      name,
      brand: b.brand,
      console: consoleName,
      category: b.category,
      price: Math.round(price * 100) / 100,
      condition: b.condition,
      description: description || null,
      image_url: imageUrl || null,
      stock,
    },
  };
}

// GET /api/staff/me -> lets the staff pages check "am I allowed in?"
app.get("/api/staff/me", requireUser, requireEmployee, (req, res) => {
  res.json({ ok: true });
});

// POST /api/staff/products -> add a product
app.post(
  "/api/staff/products",
  requireUser,
  requireEmployee,
  async (req, res) => {
    const parsed = parseProduct(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const { data, error } = await req.db
      .from("products")
      .insert(parsed.row)
      .select("id")
      .single();

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Couldn't add the product." });
    }
    res.status(201).json({ id: data.id });
  },
);

// PUT /api/staff/products/5 -> edit a product
app.put(
  "/api/staff/products/:id",
  requireUser,
  requireEmployee,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(400).json({ error: "Invalid product id." });

    const parsed = parseProduct(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const { data, error } = await req.db
      .from("products")
      .update(parsed.row)
      .eq("id", id)
      .select("id");

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Couldn't save the product." });
    }
    if (!data || data.length === 0)
      return res.status(404).json({ error: "Product not found." });
    res.json({ ok: true });
  },
);

// DELETE /api/staff/products/5 -> delete a product.
// Past orders keep their own copy of the name and price.
app.delete(
  "/api/staff/products/:id",
  requireUser,
  requireEmployee,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id))
      return res.status(400).json({ error: "Invalid product id." });

    const { data, error } = await req.db
      .from("products")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) {
      console.error(error);
      return res.status(500).json({ error: "Couldn't delete the product." });
    }
    if (!data || data.length === 0)
      return res.status(404).json({ error: "Product not found." });
    res.json({ ok: true });
  },
);

// ---------- Orders ----------
const PAYMENT_METHODS = ["card", "apple_pay", "klarna", "store_credit"];

// POST /api/orders -> places an order, returns { id }
app.post("/api/orders", requireUser, async (req, res) => {
  const { items, paymentMethod, useCredit, shipping } = req.body || {};

  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    return res.status(400).json({ error: "Your cart is empty or invalid." });
  }
  const cleanItems = items.map((item) => ({
    id: Number(item && item.id),
    qty: Number(item && item.qty),
  }));
  const badItem = cleanItems.some(
    (item) =>
      !Number.isInteger(item.id) ||
      !Number.isInteger(item.qty) ||
      item.qty < 1 ||
      item.qty > 10,
  );
  if (badItem) return res.status(400).json({ error: "Your cart is invalid." });

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({ error: "Choose a payment method." });
  }

  const ship = shipping || {};
  const fields = ["name", "address", "city", "state", "zip"];
  const complete = fields.every(
    (field) =>
      typeof ship[field] === "string" &&
      ship[field].trim().length > 0 &&
      ship[field].length <= 150,
  );
  if (!complete) {
    return res
      .status(400)
      .json({ error: "Please fill in every shipping field." });
  }

  // The database function does the real work (prices, stock, credit)
  const { data, error } = await req.db.rpc("place_order", {
    p_items: cleanItems,
    p_payment_method: paymentMethod,
    p_use_credit: useCredit === true,
    p_ship_name: ship.name,
    p_ship_address: ship.address,
    p_ship_city: ship.city,
    p_ship_state: ship.state,
    p_ship_zip: ship.zip,
  });

  if (error) {
    // P0001 = a message we wrote ourselves in the function, safe to show.
    // Anything else is logged here and hidden from the user.
    if (error.code === "P0001")
      return res.status(400).json({ error: error.message });
    console.error(error);
    return res.status(500).json({ error: "Couldn't place your order." });
  }
  res.status(201).json({ id: data });
});

// GET /api/orders -> the logged-in customer's own orders, newest first
app.get("/api/orders", requireUser, async (req, res) => {
  const { data, error } = await req.db
    .from("orders")
    .select("*, order_items(*)")
    .eq("user_id", req.user.id) // employees can see all orders, so we filter explicitly
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    return res.status(500).json({ error: "Couldn't load your orders." });
  }
  res.json(data);
});

app.listen(PORT, () => {
  console.log(`The Vault API running at http://localhost:${PORT}`);
});
