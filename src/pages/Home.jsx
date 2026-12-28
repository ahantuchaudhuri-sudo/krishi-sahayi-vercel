import { useState } from "react";
import { ArrowRight, Check, Heart, Leaf, MapPin, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Footer from "../components/Footer.jsx";
import Header from "../components/Header.jsx";
import { useCart } from "../lib/cart.jsx";
import { CATEGORIES, EMAIL_PATTERN } from "../lib/format.js";
import { useProducts } from "../lib/queries.js";

const GRAPES_IMAGE =
  "https://images.unsplash.com/photo-1660139890961-b1ea4738cf16?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85&w=1400";
const FILTERS = ["All", ...CATEGORIES];

function ProductCard({ product, featured, onAdd, onBuy }) {
  return (
    <article
      className={`group overflow-hidden rounded-2xl border border-stone-200 bg-[#fcfbf7] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-950/10 ${featured ? "sm:col-span-2" : ""}`}
      data-testid={`product-card-${product.id}`}
    >
      <div className={`relative overflow-hidden ${featured ? "h-72" : "h-52"}`}>
        <img src={product.imageUrl} alt={product.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" data-testid={`product-image-${product.id}`} />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-emerald-950" data-testid={`product-origin-${product.id}`}>{product.origin}</span>
        {!product.isHouse && <span className="absolute right-4 top-4 rounded-full bg-orange-700 px-3 py-1 text-xs font-bold text-white" data-testid={`product-seller-badge-${product.id}`}>Local seller</span>}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700" data-testid={`product-category-${product.id}`}>{product.category}</p>
            <h3 className="mt-1 font-heading text-lg font-extrabold text-stone-900" data-testid={`product-name-${product.id}`}>{product.name}</h3>
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-bold text-emerald-900" data-testid={`product-price-${product.id}`}>₹{product.priceRupees}</p>
            <p className="text-xs text-stone-500">/ {product.unit}</p>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600" data-testid={`product-description-${product.id}`}>{product.description}</p>
        <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-4 text-xs text-stone-500">
          <span data-testid={`product-rating-${product.id}`}>{product.rating ? `★ ${product.rating} (${product.reviewCount})` : "New this week"}</span>
          <span className="flex items-center gap-1 text-emerald-700" data-testid={`product-stock-${product.id}`}><Check size={13} /> {product.stockLabel}</span>
        </div>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onAdd} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-900 px-4 py-2.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800" data-testid={`add-to-cart-${product.id}-button`}>
            <ShoppingBag size={16} /> Add to cart
          </button>
          <button type="button" onClick={onBuy} aria-label={`Buy ${product.name} now`} className="rounded-lg border border-orange-300 bg-orange-50 px-3 text-orange-800 transition-colors duration-200 hover:bg-orange-100" data-testid={`buy-now-${product.id}-button`}>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

function Newsletter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const check = () => (EMAIL_PATTERN.test(email.trim()) ? "" : "Enter a valid email address");

  const submit = (event) => {
    event.preventDefault();
    const found = check();
    setError(found);
    if (found) return;
    toast.success("You're on the harvest list", { description: "We'll send the next Chennai dispatch update." });
    setEmail("");
  };

  return (
    <section className="bg-[#f4f2eb]" data-testid="newsletter-section">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">Stay close to the crop</p>
          <h2 className="mt-2 font-heading text-2xl font-extrabold text-emerald-950" data-testid="newsletter-heading">Get the next Chennai dispatch.</h2>
          <p className="mt-2 text-sm text-stone-600">One useful note each week. No noise, no spam.</p>
        </div>
        <form className="w-full max-w-lg" onSubmit={submit} noValidate data-testid="newsletter-form">
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => email && setError(check())}
              placeholder="you@example.com"
              aria-label="Email address"
              aria-invalid={Boolean(error)}
              className="field flex-1"
              data-testid="newsletter-email-input"
            />
            <button type="submit" className="rounded-xl bg-orange-700 px-5 text-sm font-bold text-white transition-colors duration-200 hover:bg-orange-800" data-testid="newsletter-submit-button">Keep me posted</button>
          </div>
          {error && <p className="error-text" data-testid="email-error-message">{error}</p>}
        </form>
      </div>
    </section>
  );
}

export default function Home() {
  const cart = useCart();
  const [filter, setFilter] = useState("All");
  const { data: products = [], isLoading, isError } = useProducts();
  const visible = filter === "All" ? products : products.filter((product) => product.category === filter);

  const add = (product) => {
    cart.add(product.id);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <div className="min-h-svh" data-testid="marketplace-page">
      <Header />
      <main>
        <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-12 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:px-8 lg:pb-24 lg:pt-20" data-testid="hero-section">
          <div className="max-w-2xl animate-rise-in">
            <div className="mb-6 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-lime-300 bg-lime-100 px-3 py-1 text-xs font-bold text-lime-900" data-testid="hero-season-badge"><Sparkles size={13} /> Fresh this season</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900" data-testid="hero-location-badge"><MapPin size={13} /> Delivering across Chennai</span>
            </div>
            <h1 className="font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-emerald-950 sm:text-5xl lg:text-6xl" data-testid="hero-heading">
              Good food should know <span className="text-orange-700">where it grew.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg" data-testid="hero-description">
              Meet the growers behind your everyday produce. Shop seasonal harvests from Nashik and Tamil Nadu, delivered to Chennai families - and pay in cash when it arrives.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#marketplace" className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/10 transition-transform duration-200 hover:-translate-y-1" data-testid="hero-shop-button">Shop the harvest <ArrowRight size={17} /></a>
              <Link to="/sell" className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3.5 text-sm font-bold text-emerald-950 transition-transform duration-200 hover:-translate-y-1" data-testid="hero-sell-button">I grow produce <Leaf size={17} /></Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 border-t border-stone-200 pt-6 text-sm text-stone-600">
              <span className="flex items-center gap-2" data-testid="hero-trust-farmers"><Check className="text-emerald-700" size={16} /> Verified growers</span>
              <span className="flex items-center gap-2" data-testid="hero-trust-cold-chain"><Truck className="text-emerald-700" size={16} /> Cold-chain dispatch</span>
              <span className="flex items-center gap-2" data-testid="hero-trust-cod"><Check className="text-emerald-700" size={16} /> Cash on delivery</span>
            </div>
          </div>
          <div className="relative" data-testid="hero-image-wrap">
            <div className="absolute -inset-3 rounded-[2rem] bg-lime-200/60 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border-8 border-white bg-white shadow-2xl shadow-emerald-950/15">
              <img src={GRAPES_IMAGE} alt="Nashik green grapes" className="h-[360px] w-full object-cover sm:h-[470px]" data-testid="nashik-grapes-hero-image" />
              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between rounded-2xl border border-white/50 bg-white/90 p-4 backdrop-blur-md">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-700">Featured harvest</p>
                  <p className="mt-1 font-heading text-lg font-extrabold text-emerald-950" data-testid="hero-card-title">Nashik Green Grapes</p>
                  <p className="text-sm text-stone-600" data-testid="hero-card-origin">Grade A · ₹120 / kg</p>
                </div>
                <span className="grid size-11 place-items-center rounded-xl bg-emerald-900 text-lime-200"><Heart size={18} /></span>
              </div>
            </div>
          </div>
        </section>

        <section id="marketplace" className="scroll-mt-24 border-y border-stone-200 bg-white" data-testid="marketplace-section">
          <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-700">The weekly mandi</p>
                <h2 className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl" data-testid="marketplace-heading">Pick your harvest</h2>
                <p className="mt-3 max-w-xl text-stone-600">Transparent prices, thoughtful growers, and produce that travels the short way home.</p>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1" data-testid="product-filter-list">
                {FILTERS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilter(item)}
                    className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold transition-colors duration-200 ${filter === item ? "border-emerald-900 bg-emerald-900 text-white" : "border-stone-200 bg-stone-50 text-stone-600 hover:border-emerald-700 hover:text-emerald-900"}`}
                    data-testid={`filter-${item.toLowerCase().replaceAll(" ", "-")}-button`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            {isLoading && <p className="mt-10 text-stone-500" data-testid="products-loading">Loading the harvest…</p>}
            {isError && <p className="mt-10 text-red-600" data-testid="products-error">Couldn't load produce. Refresh to try again.</p>}
            {!isLoading && !isError && visible.length === 0 && <p className="mt-10 text-stone-500" data-testid="products-empty">Nothing in this category yet.</p>}
            <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {visible.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  featured={index === 0 && filter === "All"}
                  onAdd={() => add(product)}
                  onBuy={() => { add(product); cart.setOpen(true); }}
                />
              ))}
            </div>
          </div>
        </section>

        <section id="ahantu" className="mx-auto grid max-w-7xl scroll-mt-24 gap-8 px-5 py-16 lg:grid-cols-[.85fr_1.15fr] lg:px-8 lg:py-24" data-testid="ahantu-section">
          <div className="overflow-hidden rounded-[2rem] bg-emerald-950">
            <img src="https://images.unsplash.com/photo-1620901433789-1d2f85a93653?auto=format&fit=crop&w=1200&q=85" alt="Ahantu farmer in a field" loading="lazy" className="size-full min-h-[360px] object-cover opacity-85" data-testid="ahantu-community-image" />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-orange-700">More than a marketplace</p>
            <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl" data-testid="ahantu-heading">Meet Ahantu.</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-600" data-testid="ahantu-description">
              A grassroots, farmer-first collective bringing smallholders, organic stewards and community aggregators together across Tamil Nadu and the Nashik–Chennai corridor.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-5" data-testid="ahantu-member-card-kavitha">
                <p className="font-heading font-bold text-emerald-950">Kavitha R.</p>
                <p className="mt-1 text-sm font-semibold text-orange-700">Grape vineyard lead</p>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">Cold-chain direct dispatch with zero middleman margin.</p>
              </div>
              <div className="rounded-2xl border border-stone-200 bg-white p-5" data-testid="ahantu-member-card-murugan">
                <p className="font-heading font-bold text-emerald-950">Murugan Selvam</p>
                <p className="mt-1 text-sm font-semibold text-orange-700">Agroforestry coordinator</p>
                <p className="mt-3 text-sm leading-relaxed text-stone-600">Coordinates 240 indigenous farmers supplying greater Chennai.</p>
              </div>
            </div>
            <Link to="/sell" className="mt-8 inline-flex w-fit items-center gap-2 font-bold text-emerald-900" data-testid="ahantu-sell-link">Grow with Ahantu - sell your produce <ArrowRight size={16} /></Link>
          </div>
        </section>

        <Newsletter />
      </main>
      <Footer />
    </div>
  );
}
