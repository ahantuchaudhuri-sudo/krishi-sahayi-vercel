import { createHash } from "node:crypto";

export const CHENNAI = "Chennai, Tamil Nadu, India";
export const CATEGORIES = ["Fruits", "Vegetables", "Grains", "Organic Specials"];
export const ORDER_STEPS = ["placed", "packed", "out_for_delivery", "delivered"];
export const HOUSE_SELLER = "house";

const GRAPES_IMAGE =
  "https://images.unsplash.com/photo-1660139890961-b1ea4738cf16?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400";

// Built-in Krishi Sahayi catalog, fulfilled by the admin accounts in ADMIN_EMAILS.
export const HOUSE_PRODUCTS = [
  {
    id: "nashik-green-grapes", name: "Nashik Green Grapes", category: "Fruits", priceRupees: 120, unit: "kg",
    origin: "Nashik Vineyards", imageUrl: GRAPES_IMAGE, rating: 4.9, reviewCount: 340,
    stockLabel: "In stock at Chennai Hub",
    description: "Grade A sweet seedless grapes, cold-chain dispatched from Nashik.",
  },
  {
    id: "organic-tomatoes", name: "Organic Country Tomatoes", category: "Vegetables", priceRupees: 68, unit: "kg",
    origin: "Kolar Growers Collective",
    imageUrl: "https://images.unsplash.com/photo-1485637701894-09ad422f6de6?auto=format&fit=crop&w=1200&q=85",
    rating: 4.8, reviewCount: 128, stockLabel: "Harvesting today",
    description: "Bright, vine-ripened tomatoes grown without synthetic pesticides.",
  },
  {
    id: "heritage-rice", name: "Kattuyanam Heritage Rice", category: "Grains", priceRupees: 154, unit: "kg",
    origin: "Thanjavur Seed Keepers",
    imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=85",
    rating: 4.7, reviewCount: 92, stockLabel: "Small batch",
    description: "A naturally grown native rice variety with a nutty, full-bodied finish.",
  },
  {
    id: "farm-vegetable-box", name: "Weekly Farm Box", category: "Organic Specials", priceRupees: 499, unit: "box",
    origin: "Ahantu Farmer Network",
    imageUrl: "https://images.unsplash.com/photo-1591586116988-62fe65164f8d?auto=format&fit=crop&w=1200&q=85",
    rating: 4.9, reviewCount: 210, stockLabel: "Free delivery over ₹500",
    description: "A rotating box of seasonal greens, roots, and fruit from direct growers.",
  },
].map((product) => ({ ...product, location: CHENNAI, isHouse: true, sellerKey: "house" }));

export const HOUSE_BY_ID = new Map(HOUSE_PRODUCTS.map((product) => [product.id, product]));

// Same rule the cart shows: ₹15 handling per order, ₹40 delivery unless the order is ₹500 or more.
export function orderTotals(subtotalPaise) {
  const handlingFeePaise = 1500;
  const deliveryFeePaise = subtotalPaise >= 50000 ? 0 : 4000;
  return { subtotalPaise, handlingFeePaise, deliveryFeePaise, totalPaise: subtotalPaise + handlingFeePaise + deliveryFeePaise };
}

// Anonymous seller code so the cart can group items per seller without exposing account IDs.
const sellerKey = (sellerId) => createHash("sha256").update(String(sellerId)).digest("hex").slice(0, 12);

export function publicListing(listing) {
  return {
    sellerKey: sellerKey(listing.sellerId),
    id: listing.id,
    name: listing.name,
    category: listing.category,
    priceRupees: listing.priceRupees,
    unit: listing.unit,
    origin: listing.origin,
    location: CHENNAI,
    imageUrl: listing.imageUrl,
    rating: null,
    reviewCount: 0,
    stockLabel: listing.stockLabel,
    description: listing.description,
    isHouse: false,
  };
}
