import { CATEGORIES } from "./catalog.js";
import { HttpError } from "./errors.js";

function text(value, label, min, max) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (cleaned.length < min) throw new HttpError(400, `${label} is required`);
  if (cleaned.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer`);
  return cleaned;
}

export function validateListing(body = {}) {
  const priceRupees = Number(body.priceRupees);
  if (!Number.isInteger(priceRupees) || priceRupees < 1 || priceRupees > 100000) {
    throw new HttpError(400, "Price must be a whole number of rupees between 1 and 100000");
  }
  if (!CATEGORIES.includes(body.category)) throw new HttpError(400, "Choose a valid category");
  const imageUrl = text(body.imageUrl, "Photo", 1, 1000);
  let parsed;
  try {
    parsed = new URL(imageUrl);
  } catch {
    throw new HttpError(400, "Photo link must be a valid https:// address");
  }
  if (parsed.protocol !== "https:") throw new HttpError(400, "Photo link must start with https://");
  return {
    name: text(body.name, "Name", 2, 80),
    category: body.category,
    priceRupees,
    unit: text(body.unit, "Unit", 1, 20),
    origin: text(body.origin, "Farm or origin", 2, 80),
    description: text(body.description, "Description", 5, 400),
    stockLabel: typeof body.stockLabel === "string" && body.stockLabel.trim()
      ? text(body.stockLabel, "Stock note", 1, 40)
      : "Fresh stock",
    imageUrl: parsed.toString(),
  };
}

export function validateDelivery(body = {}) {
  const phone = typeof body.phone === "string" ? body.phone.replace(/\s+/g, "") : "";
  if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(400, "Enter a valid 10-digit mobile number");
  const pincode = typeof body.pincode === "string" ? body.pincode.trim() : "";
  if (!/^60[0-3]\d{3}$/.test(pincode)) throw new HttpError(400, "We deliver in Chennai only - enter a Chennai pin code (600xxx)");
  return {
    name: text(body.name, "Name", 2, 60),
    phone,
    address: text(body.address, "Address", 8, 200),
    pincode,
  };
}

// Merges duplicate lines and caps the cart so one request can't create huge documents.
export function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, "Your cart is empty");
  if (items.length > 20) throw new HttpError(400, "An order can contain at most 20 different items");
  const merged = new Map();
  for (const item of items) {
    const productId = typeof item?.productId === "string" ? item.productId.slice(0, 64) : "";
    const quantity = Number(item?.quantity);
    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new HttpError(400, "Each item needs a quantity between 1 and 20");
    }
    merged.set(productId, Math.min(20, (merged.get(productId) || 0) + quantity));
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}
