import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Show, SignInButton, UserButton } from "@clerk/react";
import { Leaf, MapPin, Menu, Package, ShoppingBag, X } from "lucide-react";
import { useCart } from "../lib/cart.jsx";
import { CHENNAI } from "../lib/format.js";

const NAV = [
  { href: "/#marketplace", label: "Marketplace", id: "marketplace" },
  { href: "/#ahantu", label: "Ahantu", id: "ahantu" },
  { to: "/sell", label: "Sell produce", id: "sell" },
  { to: "/orders", label: "My orders", id: "orders" },
];

function NavItem({ item, className, onClick, testId }) {
  if (item.to) {
    return <Link to={item.to} onClick={onClick} className={className} data-testid={testId}>{item.label}</Link>;
  }
  return <a href={item.href} onClick={onClick} className={className} data-testid={testId}>{item.label}</a>;
}

export default function Header() {
  const cart = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  // Escape closes the menu, and the page behind it doesn't scroll while it's open.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-[#fcfbf7]/95 backdrop-blur-md" data-testid="site-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className="grid size-11 place-items-center rounded-xl border border-stone-200 bg-white text-emerald-950 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 lg:hidden"
              data-testid="mobile-menu-button"
            >
              <Menu size={21} />
            </button>
            <Link to="/" className="flex items-center gap-2" data-testid="brand-home-link">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-lime-200"><Leaf size={21} /></span>
              <span className="font-heading text-lg font-extrabold tracking-tight text-emerald-950" data-testid="brand-name">Krishi Sahayi</span>
            </Link>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-semibold text-stone-600 lg:flex" data-testid="desktop-navigation">
            {NAV.map((item) => (
              <NavItem key={item.id} item={item} className="transition-colors duration-200 hover:text-emerald-900" testId={`desktop-${item.id}-link`} />
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950 sm:flex" data-testid="location-chip">
              <MapPin size={14} /> {CHENNAI}
            </div>
            <button
              type="button"
              onClick={() => cart.setOpen(true)}
              aria-label="Open cart"
              className="relative grid size-11 place-items-center rounded-xl border border-stone-200 bg-white text-emerald-950 transition-transform duration-200 hover:-translate-y-0.5"
              data-testid="cart-button"
            >
              <ShoppingBag size={19} />
              {cart.count > 0 && (
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-orange-700 text-[10px] font-bold text-white" data-testid="cart-count">{cart.count}</span>
              )}
            </button>
            <Show when="signed-out">
              <SignInButton>
                <button type="button" className="hidden rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 sm:block" data-testid="header-sign-in-button">Sign in</button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <div data-testid="header-user-button"><UserButton /></div>
            </Show>
          </div>
        </div>
        <div className="border-t border-stone-200 bg-amber-50 px-5 py-2 sm:hidden" data-testid="mobile-location-strip">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-950" data-testid="mobile-location-chip"><MapPin size={13} /> {CHENNAI}</p>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-emerald-950/30 lg:hidden" onClick={closeMenu} data-testid="mobile-menu-backdrop">
          <aside
            className="flex h-full w-[min(86vw,360px)] animate-slide-in-left flex-col bg-emerald-950 p-6 text-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-label="Navigation menu"
            data-testid="mobile-navigation-drawer"
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-xl font-extrabold" data-testid="mobile-menu-title">Menu</span>
              <button type="button" onClick={closeMenu} aria-label="Close navigation menu" className="grid size-10 place-items-center rounded-xl bg-white/10 transition-colors duration-200 hover:bg-white/20" data-testid="mobile-menu-close-button"><X size={20} /></button>
            </div>
            <nav className="mt-10 grid gap-1.5">
              {NAV.map((item) => (
                <NavItem key={item.id} item={item} onClick={closeMenu} className="rounded-xl px-4 py-3 font-semibold transition-colors duration-200 hover:bg-white/10" testId={`mobile-${item.id}-link`} />
              ))}
              <button type="button" onClick={() => { closeMenu(); cart.setOpen(true); }} className="flex items-center justify-between rounded-xl px-4 py-3 text-left font-semibold transition-colors duration-200 hover:bg-white/10" data-testid="mobile-cart-link">
                <span className="flex items-center gap-2"><ShoppingBag size={17} /> Cart</span><span>{cart.count}</span>
              </button>
              <Show when="signed-out">
                <button type="button" onClick={() => { closeMenu(); navigate("/sign-in"); }} className="mt-3 rounded-xl bg-lime-300 px-4 py-3 text-left font-bold text-emerald-950" data-testid="mobile-sign-in-link">Sign in / create account</button>
              </Show>
            </nav>
            <p className="mt-auto flex items-start gap-2 text-sm leading-relaxed text-emerald-100" data-testid="mobile-menu-caption">
              <Package size={16} className="mt-0.5 shrink-0" /> Cash on delivery across Chennai. Pay when your harvest arrives.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
