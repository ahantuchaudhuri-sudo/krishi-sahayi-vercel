import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Show, SignInButton } from "@clerk/react";
import { Check, Leaf, MapPin, Pencil, Phone, Plus, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Footer from "../components/Footer.jsx";
import Header from "../components/Header.jsx";
import ListingForm from "../components/ListingForm.jsx";
import OrderSteps from "../components/OrderSteps.jsx";
import { api } from "../lib/api.js";
import { formatDate, money, nextStep, ORDER_STEPS } from "../lib/format.js";
import { useMe } from "../lib/queries.js";

function RoleCard({ me }) {
  const queryClient = useQueryClient();
  const setRole = useMutation({
    mutationFn: (role) => api.patch("/me/role", { role }),
    onSuccess: (profile) => {
      queryClient.setQueryData(["me"], profile);
      toast.success(profile.role === "seller" ? "Seller account switched on" : "Shopping as a customer");
    },
    onError: (error) => toast.error(error.message),
  });
  const option = (role, label, Icon) => {
    const active = me?.role === role;
    return (
      <button
        type="button"
        onClick={() => setRole.mutate(role)}
        disabled={setRole.isPending || active}
        aria-pressed={active}
        className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-colors duration-200 ${active ? "border-emerald-900 bg-emerald-900 text-white" : "border-stone-300 bg-white text-emerald-950 hover:border-emerald-700"}`}
        data-testid={`choose-${role}-role-button`}
      >
        {active ? <Check size={16} /> : <Icon size={16} />} {label}
      </button>
    );
  };
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6" data-testid="account-role-card">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Your account type</p>
      <p className="mt-2 text-sm text-stone-600" data-testid="account-role-description">Switch anytime. Sellers can list produce and deliver their own orders.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {option("customer", "Customer", Store)}
        {option("seller", "Seller / Farmer", Leaf)}
      </div>
    </div>
  );
}

function MyListings({ photoUploadEnabled }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // null | "new" | listing
  const { data: listings = [], isLoading } = useQuery({ queryKey: ["my-listings"], queryFn: () => api.get("/listings/mine") });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["my-listings"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };
  const save = useMutation({
    mutationFn: (values) => (editing?.id ? api.patch(`/listings/${editing.id}`, values) : api.post("/listings", values)),
    onSuccess: () => {
      toast.success(editing?.id ? "Listing updated" : "Your produce is live in the marketplace");
      setEditing(null);
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/listings/${id}`),
    onSuccess: () => {
      toast.success("Listing removed");
      refresh();
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6" data-testid="my-listings-section">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-extrabold text-emerald-950" data-testid="my-listings-heading">My produce</h2>
        {!editing && (
          <button type="button" onClick={() => setEditing("new")} className="flex items-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-orange-800" data-testid="add-listing-button">
            <Plus size={16} /> Add produce
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5" data-testid="listing-editor">
          <p className="mb-4 font-bold text-emerald-950">{editing === "new" ? "New listing" : `Editing ${editing.name}`}</p>
          <ListingForm
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? null : editing}
            photoUploadEnabled={photoUploadEnabled}
            submitting={save.isPending}
            onSubmit={(values) => save.mutate(values)}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {isLoading ? (
        <p className="mt-5 text-sm text-stone-500" data-testid="my-listings-loading">Loading…</p>
      ) : listings.length === 0 && !editing ? (
        <p className="mt-5 text-sm text-stone-500" data-testid="my-listings-empty">You haven't listed anything yet. Add your first harvest - customers see it straight away.</p>
      ) : (
        <ul className="mt-5 grid gap-3">
          {listings.map((listing) => (
            <li key={listing.id} className="flex items-center gap-3 rounded-xl border border-stone-200 p-3" data-testid={`my-listing-${listing.id}`}>
              <img src={listing.imageUrl} alt={listing.name} className="size-14 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-emerald-950" data-testid={`my-listing-name-${listing.id}`}>{listing.name}</p>
                <p className="text-sm text-stone-600" data-testid={`my-listing-price-${listing.id}`}>₹{listing.priceRupees} / {listing.unit} · {listing.category}</p>
              </div>
              <button type="button" onClick={() => setEditing(listing)} aria-label={`Edit ${listing.name}`} className="grid size-9 place-items-center rounded-lg border border-stone-300 text-emerald-900 transition-colors duration-200 hover:bg-stone-100" data-testid={`edit-listing-${listing.id}-button`}><Pencil size={15} /></button>
              <button
                type="button"
                onClick={() => window.confirm(`Remove ${listing.name} from the marketplace?`) && remove.mutate(listing.id)}
                aria-label={`Remove ${listing.name}`}
                className="grid size-9 place-items-center rounded-lg border border-red-200 text-red-700 transition-colors duration-200 hover:bg-red-50"
                data-testid={`delete-listing-${listing.id}-button`}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FulfilOrders({ isAdmin }) {
  const queryClient = useQueryClient();
  const { data: orders = [], isLoading } = useQuery({ queryKey: ["seller-orders"], queryFn: () => api.get("/seller/orders") });
  const advance = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/seller/orders/${id}/status`, { status }),
    onSuccess: (order) => {
      toast.success(`Order marked as ${ORDER_STEPS.find((step) => step.key === order.status)?.label}`);
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: ["seller-orders"] });
    },
  });

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6" data-testid="fulfil-orders-section">
      <h2 className="font-heading text-xl font-extrabold text-emerald-950" data-testid="fulfil-orders-heading">Orders to deliver</h2>
      {isAdmin && <p className="mt-1 text-sm text-stone-600" data-testid="admin-house-note">You also manage orders for the built-in Krishi Sahayi catalog.</p>}
      {isLoading ? (
        <p className="mt-5 text-sm text-stone-500">Loading…</p>
      ) : orders.length === 0 ? (
        <p className="mt-5 text-sm text-stone-500" data-testid="fulfil-orders-empty">No orders yet. They'll appear here as soon as a customer orders your produce.</p>
      ) : (
        <ul className="mt-5 grid gap-4">
          {orders.map((order) => {
            const next = nextStep(order.status);
            return (
              <li key={order.id} className="rounded-xl border border-stone-200 p-4" data-testid={`fulfil-order-${order.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">{formatDate(order.createdAt)}{order.isHouse ? " · Krishi Sahayi catalog" : ""}</p>
                    <p className="mt-1 font-bold text-emerald-950" data-testid={`fulfil-order-customer-${order.id}`}>{order.delivery.name}</p>
                  </div>
                  <p className="font-heading text-lg font-extrabold text-emerald-950" data-testid={`fulfil-order-total-${order.id}`}>Collect {money(order.totalPaise)}</p>
                </div>
                <p className="mt-2 text-sm text-stone-700">{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</p>
                <div className="mt-2 grid gap-1 text-sm text-stone-600">
                  <p className="flex items-start gap-1.5"><MapPin size={14} className="mt-0.5 shrink-0" /> {order.delivery.address}, Chennai {order.delivery.pincode}</p>
                  <a href={`tel:${order.delivery.phone}`} className="flex items-center gap-1.5 font-semibold text-emerald-900" data-testid={`fulfil-order-phone-${order.id}`}><Phone size={14} /> {order.delivery.phone}</a>
                </div>
                <div className="mt-4"><OrderSteps status={order.status} testId={`fulfil-steps-${order.id}`} /></div>
                {next ? (
                  <button
                    type="button"
                    onClick={() => advance.mutate({ id: order.id, status: next.key })}
                    disabled={advance.isPending}
                    className="mt-4 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:opacity-60"
                    data-testid={`advance-order-${order.id}-button`}
                  >
                    Mark as {next.label}{next.key === "delivered" ? " (cash collected)" : ""}
                  </button>
                ) : (
                  <p className="mt-4 text-sm font-bold text-emerald-800" data-testid={`fulfil-order-done-${order.id}`}>Delivered and paid ✓</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function SellerArea({ photoUploadEnabled }) {
  const { data: me, isLoading, isError, error } = useMe();
  if (isLoading) return <p className="text-stone-500" data-testid="seller-loading">Loading your account…</p>;
  if (isError) return <p className="text-red-600" data-testid="seller-error">{error.message}</p>;
  return (
    <div className="grid gap-6">
      <RoleCard me={me} />
      {me.role === "seller" && <MyListings photoUploadEnabled={photoUploadEnabled} />}
      {(me.role === "seller" || me.isAdmin) && <FulfilOrders isAdmin={me.isAdmin} />}
    </div>
  );
}

export default function Seller({ photoUploadEnabled }) {
  return (
    <div className="flex min-h-svh flex-col" data-testid="seller-page">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-12">
        <span className="grid size-14 place-items-center rounded-2xl bg-emerald-900 text-lime-200"><Store size={26} /></span>
        <h1 className="mt-6 font-heading text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl" data-testid="seller-heading">Sell with Ahantu.</h1>
        <p className="mt-3 max-w-xl text-stone-600" data-testid="seller-description">List your harvest at your own price, and deliver to Chennai families who pay cash on delivery.</p>
        <div className="mt-8">
          <Show when="signed-in"><SellerArea photoUploadEnabled={photoUploadEnabled} /></Show>
          <Show when="signed-out">
            <div className="rounded-2xl border border-stone-200 bg-white p-8" data-testid="seller-signed-out">
              <p className="text-stone-600">Sign in or create an account to start selling.</p>
              <SignInButton>
                <button type="button" className="mt-4 rounded-xl bg-emerald-900 px-5 py-3 text-sm font-bold text-white" data-testid="seller-sign-in-button">Sign in to continue</button>
              </SignInButton>
            </div>
          </Show>
        </div>
      </main>
      <Footer />
    </div>
  );
}
