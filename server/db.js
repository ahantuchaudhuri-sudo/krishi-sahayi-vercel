import { MongoClient } from "mongodb";
import { HttpError } from "./errors.js";

// One MongoClient per warm serverless instance; Vercel reuses globalThis between requests.
const g = globalThis;

async function ensureIndexes(db) {
  await Promise.all([
    db.collection("users").createIndex({ userId: 1 }, { unique: true }),
    db.collection("listings").createIndex({ id: 1 }, { unique: true }),
    db.collection("listings").createIndex({ sellerId: 1, isDeleted: 1, createdAt: -1 }),
    db.collection("orders").createIndex({ id: 1 }, { unique: true }),
    db.collection("orders").createIndex({ ownerId: 1, createdAt: -1 }),
    db.collection("orders").createIndex({ sellerId: 1, createdAt: -1 }),
  ]);
}

export async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new HttpError(503, "Database is not configured yet (MONGODB_URI is missing)");
  const dbName = process.env.MONGODB_DB || "krishi_sahayi";
  if (!g.__ksMongo) {
    const client = new MongoClient(uri, { maxPoolSize: 10 });
    g.__ksMongo = client
      .connect()
      .then(async (connected) => {
        await ensureIndexes(connected.db(dbName));
        return connected;
      })
      .catch((error) => {
        g.__ksMongo = null; // let the next request retry instead of caching a failed connection
        throw error;
      });
  }
  const client = await g.__ksMongo;
  return client.db(dbName);
}
