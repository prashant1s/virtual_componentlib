import "dotenv/config";

const value = (name, fallback = "") => {
  const configured = process.env[name]?.trim();
  return configured || fallback;
};

export const env = {
  nodeEnv: value("NODE_ENV", "development"),
  port: Number(value("PORT", "8000")),
  mongoUrl: value("MONGODB_URL"),
  jwtSecret: value("JWT_SECRET"),
  clientUrls: value("CLIENT_URL", "http://localhost:5173")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
  firebaseProjectId: value("FIREBASE_PROJECT_ID", "virtualdemo-707f4"),
  openRouterApiKey: value("OPENROUTER_API_KEY"),
  openRouterModel: value("OPENROUTER_MODEL", "openrouter/free"),
  appUrl: value("APP_URL", "http://localhost:5173"),
  razorpayKeyId: value("RAZORPAY_KEY_ID"),
  razorpayKeySecret: value("RAZORPAY_KEY_SECRET"),
};

export const getIntegrationStatus = () => ({
  database: Boolean(env.mongoUrl),
  authentication: Boolean(env.jwtSecret && env.firebaseProjectId),
  ai: Boolean(env.openRouterApiKey),
  payments: Boolean(env.razorpayKeyId && env.razorpayKeySecret),
});

export const assertCoreConfig = () => {
  const missing = [];
  if (env.nodeEnv !== "production" && env.razorpayKeyId && !env.razorpayKeyId.startsWith("rzp_test_")) {
    throw new Error("Use Razorpay Test Mode keys for development.");
  }

  if (!env.mongoUrl) missing.push("MONGODB_URL");
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    missing.push("JWT_SECRET (at least 32 characters)");
  }

  if (missing.length) {
    throw new Error(`Missing required server configuration: ${missing.join(", ")}`);
  }
};

