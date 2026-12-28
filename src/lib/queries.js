import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { api } from "./api.js";

export const useProducts = () =>
  useQuery({ queryKey: ["products"], queryFn: () => api.get("/products") });

// The signed-in person's role (customer / seller) and whether they manage the built-in catalog.
export function useMe() {
  const { isSignedIn } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: () => api.get("/me"), enabled: Boolean(isSignedIn), retry: false });
}
