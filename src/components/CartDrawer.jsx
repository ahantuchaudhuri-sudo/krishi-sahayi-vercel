import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { ArrowLeft, ArrowRight, Banknote, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api.js";
import { useCart } from "../lib/cart.jsx";
import { estimateCheckout, money } from "../lib/format.js";
import { useProducts } from "../lib/queries.js";

const EMPTY_DELIVERY = { name: "", phone: "", address: "", pincode: "" };

// Same rules the server checks.
function checkDelivery(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = "Enter your name";
  if (!/^[6-9]\d{9}$/.test(values.phone.replace(/\s+/g, ""))) errors.phone = "Enter a valid 10-digit mobile number";
  if (values.address.trim().length < 8) errors.address = "Enter your full delivery address";
  if (!/^60[0-3]\d{3}$/.test(values.pincode.trim())) errors.pincode = "We deliver in Chennai only - enter a Chennai pin code (600xxx)";
  return errors;
}

function Field({ id, label, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p className="error-text" data-testid={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function CartDrawer() {
  const cart = useCart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isSignedIn } = useAuth();
  const { data: products = [] } = useProducts();
  const [step, setStep] = useState("cart");
  const [delivery, setDelivery] = useState(EMPTY_DELIVERY);
  const [errors, setErrors] = useState({});

  const lines = cart.lines.map((line) => ({ ...line, product: products.find((p) => p.id === line.productId) }));
  const available = lines.filter((line) => line.product);
  const hasUnavailable = products.length > 0 && available.length !== lines.length;
  const estimate = estimateCheckout(available);

  const placeOrder = useMutation({
    mutationFn: () => api.post("/orders", { items: cart.lines, delivery }),
    onSuccess: (orders) => {
      const total = orders.reduce((sum, order) => sum + order.totalPaise, 0);
      cart.clear();
      cart.setOpen(false);
      setStep("cart");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order placed!", { description: `Pay ${money(total)} in cash when it arrives.` });
      navigate("/orders");
    },
    onError: (error) => toast.error(error.message),
  });

  if (!cart.open) return null;
  const close = () => cart.setOpen(false);

  const goToDetails = () => {
    if (!isSignedIn) {
      close();
      toast.info("Sign in to place your order");
      navigate("/sign-in");
      return;
    }
    setStep("details");
  };

  const submit = (event) => {
    event.preventDefault();
    const found = checkDelivery(delivery);
    setErrors(found);
    if (Object.keys(found).length === 0) placeOrder.mutate();
  };

  const update = (key) => (event) => setDelivery((current) => ({ ...current, [key]: event.target.value }));

  return (
    <div className="fixed inset-0 z-50 bg-emerald-950/30" onClick={close} data-testid="cart-backdrop">
      <aside
        className="absolute right-0 top-0 flex h-full w-[min(94vw,460px)] animate-slide-in-right flex-col overflow-y-auto bg-[#fcfbf7] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label="Cart"
        data-testid="cart-drawer"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700" data-testid="cart-kicker">{step === "cart" ? "Your basket" : "Delivery details"}</p>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-emerald-950" data-testid="cart-heading">{step === "cart" ? "Ready to order?" : "Where should we deliver?"}</h2>
          </div>
          <button type="button" onClick={close} aria-label="Close cart" className="grid size-10 place-items-center rounded-xl border border-stone-200 bg-white transition-colors duration-200 hover:bg-stone-100" data-testid="cart-close-button"><X size={18} /></button>
        </div>

        {lines.length === 0 ? (
          <div className="grid flex-1 place-items-center text-center">
            <div>
              <ShoppingBag className="mx-auto text-stone-300" size={42} />
              <p className="mt-4 font-heading font-bold text-emerald-950" data-testid="cart-empty-message">Your basket is waiting for the harvest.</p>
              <button type="button" onClick={close} className="mt-3 font-bold text-orange-700" data-testid="cart-continue-shopping-button">Continue shopping</button>
            </div>
          </div>
        ) : step === "cart" ? (
          <>
            <ul className="mt-8 grid gap-4">
              {lines.map((line) => (
                <li key={line.productId} className="flex gap-3 border-b border-stone-200 pb-4" data-testid={`cart-line-${line.productId}`}>
                  {line.product ? (
                    <img src={line.product.imageUrl} alt={line.product.name} className="size-16 rounded-xl object-cover" />
                  ) : (
                    <div className="size-16 rounded-xl bg-stone-200" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-emerald-950" data-testid={`cart-name-${line.productId}`}>{line.product?.name || "No longer available"}</p>
                    {line.product && <p className="mt-1 text-sm text-stone-600">₹{line.product.priceRupees} / {line.product.unit}</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <button type="button" onClick={() => cart.change(line.productId, -1)} aria-label="Decrease quantity" className="grid size-7 place-items-center rounded-lg border border-stone-300 transition-colors duration-200 hover:bg-stone-100" data-testid={`decrease-${line.productId}-button`}><Minus size={13} /></button>
                      <span className="w-6 text-center text-sm font-bold" data-testid={`quantity-${line.productId}`}>{line.quantity}</span>
                      <button type="button" onClick={() => cart.change(line.productId, 1)} aria-label="Increase quantity" className="grid size-7 place-items-center rounded-lg border border-stone-300 transition-colors duration-200 hover:bg-stone-100" data-testid={`increase-${line.productId}-button`}><Plus size={13} /></button>
                    </div>
                  </div>
                  {line.product && <p className="font-mono font-bold text-emerald-900">₹{line.product.priceRupees * line.quantity}</p>}
                </li>
              ))}
            </ul>
            <dl className="mt-8 grid gap-3 border-t border-stone-200 pt-5 text-sm">
              <div className="flex justify-between text-stone-600"><dt>Subtotal</dt><dd data-testid="cart-subtotal">{money(estimate.subtotal)}</dd></div>
              <div className="flex justify-between text-stone-600"><dt>Handling</dt><dd data-testid="cart-handling">{money(estimate.handling)}</dd></div>
              <div className="flex justify-between text-stone-600"><dt>Delivery to Chennai</dt><dd data-testid="cart-delivery">{estimate.delivery ? money(estimate.delivery) : "Free"}</dd></div>
              <div className="mt-2 flex justify-between border-t border-stone-200 pt-4 text-lg font-extrabold text-emerald-950"><dt>Total</dt><dd data-testid="cart-total">{money(estimate.total)}</dd></div>
            </dl>
            {estimate.orderCount > 1 && (
              <p className="mt-3 text-xs text-stone-500" data-testid="cart-split-note">Items from {estimate.orderCount} sellers arrive as {estimate.orderCount} separate deliveries.</p>
            )}
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-lime-300 bg-lime-50 p-3 text-sm font-semibold text-lime-950" data-testid="cod-badge">
              <Banknote size={18} /> Cash on delivery - pay when it arrives
            </div>
            {hasUnavailable && <p className="error-text" data-testid="cart-unavailable-message">Remove items that are no longer available to continue.</p>}
            <button
              type="button"
              onClick={goToDetails}
              disabled={hasUnavailable || available.length === 0}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 py-4 font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              data-testid="proceed-to-checkout-button"
            >
              Continue to delivery details <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <form onSubmit={submit} noValidate className="mt-8 grid gap-4" data-testid="delivery-form">
            <Field id="delivery-name" label="Full name" error={errors.name}>
              <input id="delivery-name" className="field" value={delivery.name} onChange={update("name")} autoComplete="name" aria-invalid={Boolean(errors.name)} data-testid="delivery-name-input" />
            </Field>
            <Field id="delivery-phone" label="Mobile number" error={errors.phone}>
              <input id="delivery-phone" className="field" value={delivery.phone} onChange={update("phone")} inputMode="numeric" autoComplete="tel-national" placeholder="98xxxxxxxx" aria-invalid={Boolean(errors.phone)} data-testid="delivery-phone-input" />
            </Field>
            <Field id="delivery-address" label="Delivery address" error={errors.address}>
              <textarea id="delivery-address" className="field min-h-24" value={delivery.address} onChange={update("address")} autoComplete="street-address" placeholder="Door no, street, area" aria-invalid={Boolean(errors.address)} data-testid="delivery-address-input" />
            </Field>
            <Field id="delivery-pincode" label="Chennai pin code" error={errors.pincode}>
              <input id="delivery-pincode" className="field" value={delivery.pincode} onChange={update("pincode")} inputMode="numeric" autoComplete="postal-code" placeholder="600001" aria-invalid={Boolean(errors.pincode)} data-testid="delivery-pincode-input" />
            </Field>
            <div className="flex justify-between border-t border-stone-200 pt-4 text-lg font-extrabold text-emerald-950">
              <span>Pay on delivery</span><span data-testid="delivery-total">{money(estimate.total)}</span>
            </div>
            <button
              type="submit"
              disabled={placeOrder.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-700 py-4 font-bold text-white transition-colors duration-200 hover:bg-orange-800 disabled:opacity-60"
              data-testid="place-order-button"
            >
              <Banknote size={18} /> {placeOrder.isPending ? "Placing your order…" : "Place order - cash on delivery"}
            </button>
            <button type="button" onClick={() => setStep("cart")} className="flex items-center justify-center gap-1 text-sm font-bold text-emerald-900" data-testid="back-to-cart-button">
              <ArrowLeft size={15} /> Back to basket
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
