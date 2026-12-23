# VirtualUI

VirtualUI is a React component gallery and AI component generator with Google
authentication, credit purchases through Razorpay, and a MongoDB/Express API.

## Local setup

1. Copy `virtual-ui-server/.env.example` to `virtual-ui-server/.env` and
   `virtual-ui-client/.env.example` to `virtual-ui-client/.env`.
2. Put a strong random value in `JWT_SECRET`.
3. Set `MONGODB_URL` to your MongoDB Atlas (or other hosted MongoDB) URI.
4. In Firebase Authentication, enable the Google provider and add the local and
   production frontend domains to **Authorized domains**. Paste the Firebase Web
   API key into `VITE_FIREBASE_API_KEY`.
5. Add an OpenRouter key to `OPENROUTER_API_KEY`.
6. Add matching Razorpay test keys to `RAZORPAY_KEY_ID` and
   `RAZORPAY_KEY_SECRET`. Live keys should only be used after Razorpay's go-live
   checklist is complete.
7. Run `npm install` and `npm run dev` in both `virtual-ui-server` and
   `virtual-ui-client`.

The API exposes `GET /api/health`, which reports whether the database and each
external integration are configured without exposing any secret values.

## Production configuration

Set `NODE_ENV=production`, use HTTPS for both applications, and set `CLIENT_URL`
and `APP_URL` to the deployed frontend origin. Multiple allowed frontend origins
can be supplied in `CLIENT_URL` as a comma-separated list.

