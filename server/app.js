import { randomUUID } from "node:crypto";
import express from "express";
import { put } from "@vercel/blob";
import { authMiddleware, clerkEnabled, requireSeller, requireUser } from "./auth.js";
import { CHENNAI, HOUSE_BY_ID, HOUSE_PRODUCTS, HOUSE_SELLER, ORDER_STEPS, orderTotals, publicListing } from "./catalog.js";
import { getDb } from "./db.js";
import { HttpError } from "./errors.js";
import { validateDelivery, validateItems, validateListing } from "./validate.js";

const app = express();
app.disable("x-powered-by");
// The website and API share one address on Vercel, so no CORS is configured:
// browsers block other sites from reading API responses.
app.use(authMiddleware());

const json = express.json({ limit: "100kb" });
const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Small per-instance limiter for order creation (serverless instances don't share memory).
const recentOrders = new Map();
function orderRateLimit(req, _res, next) {
  const now = Date.now();
  const recent = (recentOrders.get(req.member.userId) || []).filter((at) => now - at < 60_000);
  if (recent.length >= 5) throw new HttpError(429, "Too many orders in a minute - please wait and try again");
  recentOrders.set(req.member.userId, [...recent, now]);
  next();
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/config", (_req, res) => {
  res.json({
    clerkPublishableKey: clerkEnabled() ? process.env.CLERK_PUBLISHABLE_KEY : "",
    location: CHENNAI,
    photoUploadEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  });
});

app.get("/api/products", async (_req, res) => {
  let listings = [];
  try {
    const db = await getDb();
    listings = await db.collection("listings").find({ isDeleted: false }).sort({ createdAt: -1 }).limit(200).toArray();
  } catch (error) {
    // The built-in catalog still shows if the database is unreachable.
    console.error("products: listings unavailable", error.message);
  }
  res.json([...HOUSE_PRODUCTS, ...listings.map(publicListing)]);
});

// ---- Account ----
app.get("/api/me", requireUser, (req, res) => {
  const { userId, role, isAdmin } = req.member;
  res.json({ userId, role, isAdmin });
});

app.patch("/api/me/role", json, requireUser, async (req, res) => {
  const role = req.body?.role;
  if (role !== "customer" && role !== "seller") throw new HttpError(400, "Role must be customer or seller");
  const db = await getDb();
  await db.collection("users").updateOne({ userId: req.member.userId }, { $set: { role } });
  res.json({ userId: req.member.userId, role, isAdmin: req.member.isAdmin });
});

// ---- Seller listings ----
const listingFields = { _id: 0, sellerId: 0, isDeleted: 0 };

app.get("/api/listings/mine", requireUser, requireSeller, async (req, res) => {
  const db = await getDb();
  const mine = await db.collection("listings")
    .find({ sellerId: req.member.userId, isDeleted: false }, { projection: listingFields })
    .sort({ createdAt: -1 }).toArray();
  res.json(mine);
});

app.post("/api/listings", json, requireUser, requireSeller, async (req, res) => {
  const listing = {
    id: randomUUID(),
    sellerId: req.member.userId,
    ...validateListing(req.body),
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const db = await getDb();
  await db.collection("listings").insertOne({ ...listing });
  const { sellerId, isDeleted, ...saved } = listing;
  res.status(201).json(saved);
});

app.patch("/api/listings/:id", json, requireUser, requireSeller, async (req, res) => {
  const db = await getDb();
  const updated = await db.collection("listings").findOneAndUpdate(
    { id: req.params.id, sellerId: req.member.userId, isDeleted: false },
    { $set: { ...validateListing(req.body), updatedAt: new Date() } },
    { returnDocument: "after", projection: listingFields },
  );
  if (!updated) throw new HttpError(404, "Listing not found");
  res.json(updated);
});

app.delete("/api/listings/:id", requireUser, requireSeller, async (req, res) => {
  const db = await getDb();
  const result = await db.collection("listings").updateOne(
    { id: req.params.id, sellerId: req.member.userId, isDeleted: false },
    { $set: { isDeleted: true, updatedAt: new Date() } },
  );
  if (!result.matchedCount) throw new HttpError(404, "Listing not found");
  res.json({ ok: true });
});

// Photo upload: the browser sends the image bytes; stored publicly in Vercel Blob.
app.post(
  "/api/uploads",
  requireUser,
  requireSeller,
  express.raw({ type: Object.keys(IMAGE_TYPES), limit: "4mb" }),
  async (req, res) => {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new HttpError(503, "Photo upload isn't set up yet - paste an image link instead");
    }
    const contentType = (req.get("content-type") || "").split(";")[0];
    const ext = IMAGE_TYPES[contentType];
    if (!ext) throw new HttpError(415, "Upload a JPG, PNG or WebP photo");
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new HttpError(400, "The photo is empty");
    const blob = await put(`listings/${req.member.userId}/${randomUUID()}.${ext}`, req.body, {
      access: "public",
      contentType,
    });
    res.status(201).json({ url: blob.url });
  },
);

// ---- Orders (cash on delivery) ----
async function resolveProduct(db, productId) {
  const house = HOUSE_BY_ID.get(productId);
  if (house) return { product: house, sellerId: HOUSE_SELLER };
  const listing = await db.collection("listings").findOne({ id: productId, isDeleted: false });
  if (!listing) throw new HttpError(404, "One of the items is no longer available - please refresh your cart");
  return { product: publicListing(listing), sellerId: listing.sellerId };
}

app.post("/api/orders", json, requireUser, orderRateLimit, async (req, res) => {
  const items = validateItems(req.body?.items);
  const delivery = validateDelivery(req.body?.delivery);
  const db = await getDb();

  // One order per seller, so each seller tracks and delivers their own part.
  const bySeller = new Map();
  for (const { productId, quantity } of items) {
    const { product, sellerId } = await resolveProduct(db, productId);
    const line = {
      productId,
      name: product.name,
      quantity,
      priceRupees: product.priceRupees,
      unit: product.unit,
      imageUrl: product.imageUrl,
    };
    bySeller.set(sellerId, [...(bySeller.get(sellerId) || []), line]);
  }

  const now = new Date();
  const orders = [...bySeller].map(([sellerId, lines]) => ({
    id: randomUUID(),
    ownerId: req.member.userId,
    sellerId,
    items: lines,
    delivery,
    ...orderTotals(lines.reduce((sum, line) => sum + line.priceRupees * line.quantity * 100, 0)),
    paymentMethod: "cod",
    paymentStatus: "pay_on_delivery",
    status: "placed",
    statusHistory: [{ status: "placed", at: now }],
    createdAt: now,
    updatedAt: now,
  }));
  await db.collection("orders").insertMany(orders.map((order) => ({ ...order })));
  res.status(201).json(orders.map(({ ownerId, sellerId, ...order }) => order));
});

app.get("/api/orders", requireUser, async (req, res) => {
  const db = await getDb();
  const orders = await db.collection("orders")
    .find({ ownerId: req.member.userId }, { projection: { _id: 0, ownerId: 0, sellerId: 0 } })
    .sort({ createdAt: -1 }).limit(100).toArray();
  res.json(orders);
});

// Sellers see their own orders; ADMIN_EMAILS accounts also fulfil the built-in catalog.
function fulfilmentFilter(member) {
  if (member.isAdmin && member.role === "seller") {
    return { $or: [{ sellerId: member.userId }, { sellerId: HOUSE_SELLER }] };
  }
  if (member.isAdmin) return { sellerId: HOUSE_SELLER };
  if (member.role === "seller") return { sellerId: member.userId };
  throw new HttpError(403, "Only sellers can see orders to fulfil");
}

app.get("/api/seller/orders", requireUser, async (req, res) => {
  const db = await getDb();
  const orders = await db.collection("orders")
    .find(fulfilmentFilter(req.member), { projection: { _id: 0, ownerId: 0 } })
    .sort({ createdAt: -1 }).limit(200).toArray();
  res.json(orders.map(({ sellerId, ...order }) => ({ ...order, isHouse: sellerId === HOUSE_SELLER })));
});

app.patch("/api/seller/orders/:id/status", json, requireUser, async (req, res) => {
  const next = req.body?.status;
  const nextIndex = ORDER_STEPS.indexOf(next);
  if (nextIndex < 1) throw new HttpError(400, "Choose a valid next step");
  const current = ORDER_STEPS[nextIndex - 1];
  const db = await getDb();
  const now = new Date();
  const update = {
    $set: { status: next, updatedAt: now, ...(next === "delivered" ? { paymentStatus: "paid" } : {}) },
    $push: { statusHistory: { status: next, at: now } },
  };
  // Only moves forward one step, and only from the expected current step (safe against double taps).
  const updated = await db.collection("orders").findOneAndUpdate(
    { id: req.params.id, status: current, ...fulfilmentFilter(req.member) },
    update,
    { returnDocument: "after", projection: { _id: 0, ownerId: 0 } },
  );
  if (!updated) throw new HttpError(409, "This order was already updated or isn't yours - refresh and try again");
  const { sellerId, ...order } = updated;
  res.json({ ...order, isHouse: sellerId === HOUSE_SELLER });
});

app.use("/api", (_req, _res) => {
  throw new HttpError(404, "Not found");
});

app.use((error, _req, res, _next) => {
  if (error instanceof HttpError) return res.status(error.status).json({ detail: error.message });
  if (error?.type === "entity.too.large") return res.status(413).json({ detail: "Photo must be under 4 MB" });
  if (error?.type === "entity.parse.failed") return res.status(400).json({ detail: "Invalid request body" });
  console.error(error);
  res.status(500).json({ detail: "Something went wrong - please try again" });
});

export default app;
