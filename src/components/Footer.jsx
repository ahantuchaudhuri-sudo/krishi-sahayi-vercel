import { Link } from "react-router-dom";
import { Leaf } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-emerald-950 text-emerald-50" data-testid="site-footer">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:flex-row sm:items-end sm:justify-between lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-lime-300 text-emerald-950"><Leaf size={18} /></span>
            <span className="font-heading text-lg font-extrabold" data-testid="footer-brand-name">Krishi Sahayi</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-emerald-100" data-testid="footer-description">
            Farm-direct produce for Chennai, built with Ahantu growers. Cash on delivery.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/sell" className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-bold transition-colors duration-200 hover:bg-emerald-900" data-testid="footer-sell-link">Sell produce</Link>
          <Link to="/orders" className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-bold transition-colors duration-200 hover:bg-emerald-900" data-testid="footer-orders-link">My orders</Link>
        </div>
      </div>
    </footer>
  );
}
