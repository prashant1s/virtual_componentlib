import crypto from "crypto";
import { env } from "../configs/env.js";

const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let certificateCache = { certificates: null, expiresAt: 0 };

const decodePart = (part) => {
  try {
    return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
  } catch {
    throw new Error("The Firebase ID token is malformed.");
  }
};

const getCertificates = async () => {
  if (certificateCache.certificates && Date.now() < certificateCache.expiresAt) {
    return certificateCache.certificates;
  }

  const response = await fetch(CERTS_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error("Google signing keys could not be loaded.");
  }

  const cacheControl = response.headers.get("cache-control") || "";
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] || 3600);
  const certificates = await response.json();

  certificateCache = {
    certificates,
    expiresAt: Date.now() + maxAge * 1000,
  };

  return certificates;
};

export const verifyFirebaseIdToken = async (idToken) => {
  if (!env.firebaseProjectId) {
    throw new Error("Firebase authentication is not configured.");
  }

  if (typeof idToken !== "string" || idToken.length > 10_000) {
    throw new Error("A Firebase ID token is required.");
  }

  const parts = idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("The Firebase ID token is malformed.");
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = decodePart(encodedHeader);
  const payload = decodePart(encodedPayload);

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("The Firebase ID token uses an invalid signing algorithm.");
  }

  const certificates = await getCertificates();
  const certificate = certificates[header.kid];

  if (!certificate) {
    certificateCache.expiresAt = 0;
    throw new Error("The Firebase ID token signing key is unknown.");
  }

  const verified = crypto.verify(
    "RSA-SHA256",
    Buffer.from(`${encodedHeader}.${encodedPayload}`),
    certificate,
    Buffer.from(encodedSignature, "base64url"),
  );

  const now = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${env.firebaseProjectId}`;

  if (
    !verified ||
    payload.aud !== env.firebaseProjectId ||
    payload.iss !== expectedIssuer ||
    typeof payload.sub !== "string" ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload.exp !== "number" ||
    payload.exp <= now ||
    typeof payload.iat !== "number" ||
    payload.iat > now + 60 ||
    payload.email_verified !== true ||
    payload.firebase?.sign_in_provider !== "google.com"
  ) {
    throw new Error("The Firebase ID token is invalid or expired.");
  }

  return payload;
};

