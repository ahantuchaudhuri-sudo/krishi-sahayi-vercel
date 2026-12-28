import { Link } from "react-router-dom";
import { SignIn, SignUp } from "@clerk/react";
import { ArrowLeft, Leaf, MapPin } from "lucide-react";
import { CHENNAI } from "../lib/format.js";

export default function AuthPage({ mode }) {
  const isSignUp = mode === "sign-up";
  return (
    <main className="grid min-h-svh lg:grid-cols-[.9fr_1.1fr]" data-testid={isSignUp ? "sign-up-page" : "sign-in-page"}>
      <section className="hidden flex-col justify-between bg-emerald-950 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2" data-testid="auth-brand-link">
          <span className="grid size-10 place-items-center rounded-xl bg-lime-300 text-emerald-950"><Leaf size={21} /></span>
          <span className="font-heading text-lg font-extrabold">Krishi Sahayi</span>
        </Link>
        <p className="max-w-md font-heading text-4xl font-extrabold leading-tight" data-testid="auth-brand-heading">A better connection between the field and your family table.</p>
        <p className="flex items-center gap-2 text-sm text-emerald-100"><MapPin size={16} /> {CHENNAI}</p>
      </section>
      <section className="flex flex-col items-center justify-center p-5 sm:p-10">
        <div className="mb-6 flex w-full max-w-[400px] items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-emerald-900" data-testid="auth-back-link"><ArrowLeft size={16} /> Back to marketplace</Link>
        </div>
        <p className="mb-5 w-full max-w-[400px] text-sm leading-relaxed text-stone-600" data-testid="auth-helper-text">
          Sign in with email and password or Google. Shoppers and sellers use the same account - switch to Seller on the Sell page.
        </p>
        {isSignUp ? (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
        ) : (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp />
        )}
      </section>
    </main>
  );
}
