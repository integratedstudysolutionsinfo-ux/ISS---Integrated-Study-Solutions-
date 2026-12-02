# ISS Admit-card Cloudflare Worker (Firebase Spark compatible)

This Worker replaces Firebase Cloud Functions for the public roll-number search and authenticated student admit-card list. It does not change Firestore rules or write/delete any existing records.

## Deploy from Cloudflare dashboard (Android-friendly)

1. Sign in to Cloudflare and open **Workers & Pages**.
2. Create a Worker named `iss-admit-card-lookup`.
3. Open **Edit code**, replace the starter code with `cloudflare/iss-admit-card-worker/src/index.ts`, and Deploy.
4. Open Worker **Settings → Variables and Secrets**. Add:
   - `FIREBASE_PROJECT_ID` (Text): `gen-lang-client-0475039368`
   - `FIREBASE_API_KEY` (Secret): the Firebase Web API key from the existing Firebase project config.
   - `FIRESTORE_DATABASE_ID` (Text): `ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab` (the named Firestore database configured by this app).
   - `SERVICE_ACCOUNT_JSON` (Secret): the full JSON key for a dedicated Google service account with read-only Firestore access.
   - `ALLOWED_ORIGIN` (Text): the exact production ISS website origin, e.g. `https://iss-integrated-study-solutions.vercel.app` (no trailing slash).
5. Enable Google Cloud Firestore API for the project and grant the service account **Cloud Datastore Viewer** only. Do not grant Editor/Owner.
6. In Worker **Settings → Variables and Secrets**, save and redeploy.
7. Copy the Worker URL (e.g. `https://iss-admit-card-lookup.<your-subdomain>.workers.dev`).
8. Add `VITE_ADMIT_CARD_LOOKUP_URL` to the frontend hosting provider's production environment variables with that URL, then trigger a new frontend deployment.

## Important security notes

- Never commit the service-account JSON or private key to GitHub or paste it into chat.
- Use a dedicated service account with read-only access. Restrict the Worker to the production site origin.
- Configure Cloudflare rate limiting for both `/public-search` and `/my-cards` (for example, 10 requests per IP per minute); the free plan's exact available controls can vary.
- Public lookup is exact-match only and returns only published cards for published exams. Because CNIC is personal data, keep the Worker URL and Firebase credentials private and review whether CNIC lookup should remain enabled before production use.
- The Worker reads Firestore through the Google REST API; it does not need Firebase Cloud Functions, Firebase Storage, or a paid Firebase plan.
- The Worker is configured for the named Firestore database used by the ISS frontend: `ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab`. Do not change it to the default database.

## Current state

The frontend now expects this Worker, but it is not live until the Worker is deployed and the frontend environment variable is configured. Test a known published roll number, Student ID, and an authenticated student account after deployment.
