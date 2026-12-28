export const CHENNAI = "Chennai, Tamil Nadu, India";
export const CATEGORIES = ["Fruits", "Vegetables", "Grains", "Organic Specials"];
export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const ORDER_STEPS = [
  { key: "placed", label: "Placed" },
  { key: "packed", label: "Packed" },
  { key: "out_for_delivery", label: "Out for delivery in Chennai" },
  { key: "delivered", label: "Delivered" },
];

export const nextStep = (status) => {
  const index = ORDER_STEPS.findIndex((step) => step.key === status);
  return ORDER_STEPS[index + 1] || null;
};

export const money = (paise) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

export const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Mirrors the server: one order per seller, ₹15 handling each, ₹40 delivery unless that order is ₹500+.
export function estimateCheckout(lines) {
  const groups = new Map();
  for (const line of lines) {
    const key = line.product.sellerKey;
    groups.set(key, (groups.get(key) || 0) + line.product.priceRupees * line.quantity * 100);
  }
  let subtotal = 0;
  let handling = 0;
  let delivery = 0;
  for (const groupSubtotal of groups.values()) {
    subtotal += groupSubtotal;
    handling += 1500;
    delivery += groupSubtotal >= 50000 ? 0 : 4000;
  }
  return { subtotal, handling, delivery, total: subtotal + handling + delivery, orderCount: groups.size };
}
