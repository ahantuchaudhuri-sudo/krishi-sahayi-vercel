# Krishi Sahayi

Krishi Sahayi is a farm-direct marketplace website for browsing produce, managing a cart, placing orders and managing seller listings.

## Project layout

- `src/` contains the React frontend.
- `server/` contains the Express API.
- `api/` contains the Vercel API entry point.
- `public/` contains static assets.
- `vercel.json` contains deployment settings.

## Run locally

Install dependencies with `npm install`. Start the frontend with `npm run dev` and open the address printed in the terminal. Check `package.json` for the available API and build commands.

To build the frontend, run `npm run build`.

## Deployment

Import the repository into Vercel using the repository root. Vercel uses the settings in `vercel.json`. The application also uses Clerk and MongoDB.

## Live site

[Open Krishi Sahayi](https://krishi-sahayi-vercel.vercel.app)
