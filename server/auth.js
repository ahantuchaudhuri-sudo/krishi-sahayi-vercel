import { clerkClient, clerkMiddleware, getAuth } from "@clerk/express";
import { getDb } from "./db.js";
import { HttpError } from "./errors.js";

export const clerkEnabled = () =>
  Boolean(process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

// Verifies the Clerk session token (Authorization: Bearer ...) on every request.
// APP_ORIGINS pins the token's authorized party (azp) to your own site address(es).
export function authMiddleware() {
  if (!clerkEnabled()) return (_req, _res, next) => next();
  const authorizedParties = (process.env.APP_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return clerkMiddleware(authorizedParties.length ? { authorizedParties } : {});
}

async function primaryEmail(userId) {
  try {
    const user = await clerkClient.users.getUser(userId);
    return (user.primaryEmailAddress?.emailAddress || "").toLowerCase();
  } catch {
    return "";
  }
}

// Signed-in user + their marketplace profile (role is stored server-side, never trusted from the client).
export async function requireUser(req, _res, next) {
  if (!clerkEnabled()) throw new HttpError(503, "Sign-in is not configured yet (Clerk keys are missing)");
  const { userId } = getAuth(req);
  if (!userId) throw new HttpError(401, "Sign in to continue");

  const db = await getDb();
  const users = db.collection("users");
  let member = await users.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, role: "customer", createdAt: new Date() } },
    { upsert: true, returnDocument: "after", projection: { _id: 0 } },
  );
  if (!member.email) {
    const email = await primaryEmail(userId);
    if (email) {
      await users.updateOne({ userId }, { $set: { email } });
      member = { ...member, email };
    }
  }
  const role = member.role === "seller" ? "seller" : "customer";
  req.member = {
    userId,
    role,
    email: member.email || "",
    isAdmin: Boolean(member.email) && adminEmails().includes(member.email),
  };
  next();
}

export function requireSeller(req, _res, next) {
  if (req.member?.role !== "seller") {
    throw new HttpError(403, "Switch your account to Seller to manage produce");
  }
  next();
}
