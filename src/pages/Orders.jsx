import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Show, SignInButton } from "@clerk/react";
import { Banknote, MapPin, PackageOpen } from "lucide-react";
import Footer from "../components/Footer.jsx";
import Header from "../components/Header.jsx";
import OrderSteps from "../components/OrderSteps.jsx";
import { api } from "../lib/api.js";
import { formatDate, money, ORDER_STEPS } from "../lib/format.js";

function OrderCard({ order }) {
  const paid = order.paymentStatus === "paid";
  const stepLabel = ORDER_STEPS.find((step) => step.key === order.status)?.label;
  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6" data-testid={`order-card-${order.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700" data-testid={`order-date-${order.id}`}>Ordered {formatDate(order.createdAt)}</p>
          <p className="mt-1 font-heading text-lg font-extrabold text-emerald-950" data-testid={`order-status-${order.id}`}>{stepLabel}</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${paid ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-950"}`}
          data-testid={`order-payment-${order.id}`}
        >
          <Banknote size={14} /> {paid ? "Paid in cash" : `Pay ${money(order.totalPaise)} on delivery`}
        </span>
      </div>
      <div className="mt-5"><OrderSteps status={order.status} testId={`order-steps-${order.id}`} /></div>
      <ul className="mt-5 grid gap-2 border-t border-stone-200 pt-4">
        {order.items.map((item) => (
          <li key={item.productId} className="flex items-center gap-3 text-sm" data-testid={`order-item-${order.id}-${item.productId}`}>
            <img src={item.imageUrl} alt={item.name} className="size-10 rounded-lg object-cover" />
            <span className="flex-1 font-semibold text-stone-800">{item.name} × {item.quantity}</span>
            <span className="font-mono text-stone-700">₹{item.priceRupees * item.quantity}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-stone-200 pt-4 text-sm">
        <p className="flex items-start gap-1.5 text-stone-600" data-testid={`order-address-${order.id}`}>
          <MapPin size={15} className="mt-0.5 shrink-0" /> {order.delivery.address}, Chennai {order.delivery.pincode}
        </p>
        <p className="font-heading text-lg font-extrabold text-emerald-950" data-testid={`order-total-${order.id}`}>{money(order.totalPaise)}</p>
      </div>
    </article>
  );
}

function OrdersList() {
  const { data: orders = [], isLoading, isError, error } = useQuery({ queryKey: ["orders"], queryFn: () => api.get("/orders") });
  if (isLoading) return <p className="text-stone-500" data-testid="orders-loading">Loading your orders…</p>;
  if (isError) return <p className="text-red-600" data-testid="orders-error">{error.message}</p>;
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center" data-testid="orders-empty">
        <PackageOpen className="mx-auto text-stone-300" size={42} />
        <p className="mt-4 font-heading font-bold text-emerald-950">No orders yet.</p>
        <Link to="/#marketplace" className="mt-2 inline-block font-bold text-orange-700" data-testid="orders-shop-link">Shop the harvest</Link>
      </div>
    );
  }
  return <div className="grid gap-5" data-testid="orders-list">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>;
}

export default function Orders() {
  return (
    <div className="flex min-h-svh flex-col" data-testid="orders-page">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Order tracking</p>
        <h1 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl" data-testid="orders-heading">My orders</h1>
        <p className="mt-3 text-stone-600">Follow each delivery from the farm to your door in Chennai.</p>
        <div className="mt-8">
          <Show when="signed-in"><OrdersList /></Show>
          <Show when="signed-out">
            <div className="rounded-2xl border border-stone-200 bg-white p-8" data-testid="orders-signed-out">
              <p className="text-stone-600">Sign in to see and track your orders.</p>
              <SignInButton>
                <button type="button" className="mt-4 rounded-xl bg-emerald-900 px-5 py-3 text-sm font-bold text-white" data-testid="orders-sign-in-button">Sign in</button>
              </SignInButton>
            </div>
          </Show>
        </div>
      </main>
      <Footer />
    </div>
  );
}
