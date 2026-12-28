import { useEffect, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { ClerkProvider, useAuth } from "@clerk/react";
import { setTokenGetter } from "./lib/api.js";
import CartDrawer from "./components/CartDrawer.jsx";
import Home from "./pages/Home.jsx";
import Orders from "./pages/Orders.jsx";
import Seller from "./pages/Seller.jsx";
import AuthPage from "./pages/AuthPage.jsx";

const appearance = {
  variables: {
    colorPrimary: "#064e3b",
    colorBackground: "#ffffff",
    colorForeground: "#17221d",
    colorBorder: "#d9e3dc",
    fontFamily: "Plus Jakarta Sans Variable, sans-serif",
    borderRadius: "0.8rem",
  },
};

function TokenBridge({ children }) {
  const { isLoaded, getToken } = useAuth();
  useEffect(() => {
    setTokenGetter(async () => (isLoaded ? getToken() : null));
    return () => setTokenGetter(null);
  }, [isLoaded, getToken]);
  return children;
}

function Message({ children, testId }) {
  return (
    <main className="grid min-h-svh place-items-center bg-[#fcfbf7] p-6 text-center text-stone-600" data-testid={testId}>
      {children}
    </main>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [failed, setFailed] = useState(false);

  // The Clerk publishable key comes from the API, so it only has to be set once in Vercel.
  useEffect(() => {
    fetch("/api/config")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("config"))))
      .then(setConfig)
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <Message testId="config-error-message">The marketplace couldn't load. Refresh to try again.</Message>;
  if (!config) return <Message testId="app-loading-message">Loading the harvest…</Message>;
  if (!config.clerkPublishableKey) {
    return (
      <Message testId="clerk-missing-message">
        Sign-in isn't set up yet. Add CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in your Vercel environment variables, then redeploy.
      </Message>
    );
  }

  return (
    <ClerkProvider
      publishableKey={config.clerkPublishableKey}
      appearance={appearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      <TokenBridge>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/marketplace" element={<Home />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/sell" element={<Seller photoUploadEnabled={config.photoUploadEnabled} />} />
          <Route path="/sign-in/*" element={<AuthPage mode="sign-in" />} />
          <Route path="/sign-up/*" element={<AuthPage mode="sign-up" />} />
          <Route path="*" element={<Home />} />
        </Routes>
        <CartDrawer />
      </TokenBridge>
    </ClerkProvider>
  );
}
