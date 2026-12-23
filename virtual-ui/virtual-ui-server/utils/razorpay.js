import Razorpay from "razorpay"
import { env } from "../configs/env.js"

let razorpay;

export const getRazorpay = () => {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    const error = new Error("Payments are not configured on the server.");
    error.statusCode = 503;
    throw error;
  }

  if (!razorpay) {
    razorpay = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }

  return razorpay;
};
