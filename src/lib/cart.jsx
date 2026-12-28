import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "krishi-sahayi-cart";

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((line) => line?.productId && line.quantity > 0) : [];
  } catch {
    return [];
  }
}

// Cart lives in the browser (kept across refreshes) until the order is placed.
export function CartProvider({ children }) {
  const [lines, setLines] = useState(loadCart);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const value = useMemo(() => {
    const add = (productId) =>
      setLines((current) => {
        const found = current.find((line) => line.productId === productId);
        if (found) {
          return current.map((line) =>
            line.productId === productId ? { ...line, quantity: Math.min(20, line.quantity + 1) } : line,
          );
        }
        return [...current, { productId, quantity: 1 }];
      });
    const change = (productId, delta) =>
      setLines((current) =>
        current
          .map((line) => (line.productId === productId ? { ...line, quantity: Math.min(20, line.quantity + delta) } : line))
          .filter((line) => line.quantity > 0),
      );
    return {
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      add,
      change,
      clear: () => setLines([]),
      open,
      setOpen,
    };
  }, [lines, open]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
