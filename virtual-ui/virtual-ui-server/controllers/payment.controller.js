import crypto from "crypto";
import { env } from "../configs/env.js";
import { getPaymentPlan } from "../configs/plans.js";
import { getRazorpay } from "../utils/razorpay.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

const hasValidSignature = (orderId, paymentId, signature) => {
  if (![orderId, paymentId, signature].every((value) => typeof value === "string")) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const received = Buffer.from(signature, "hex");

  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
};
export const createOrder = async (req, res) => {
  try {
    const plan = getPaymentPlan(req.body?.planId);
    if (!plan) {
      return res.status(400).json({ message: "Invalid payment plan." });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: plan.amount * 100,
      currency: plan.currency,
      receipt: `vu_${Date.now()}_${String(req.userId).slice(-6)}`,
      notes: { planId: plan.id, userId: String(req.userId) },
    });

    await Payment.create({
      userId: req.userId,
      planId: plan.id,
      amount: plan.amount,
      currency: plan.currency,
      aiCredits: plan.aiCredits,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
      plan: {
        id: plan.id,
        name: plan.name,
        aiCredits: plan.aiCredits,
      },
    });
  } catch (error) {
    console.error("Create payment order error:", error);
    return res.status(error.statusCode || 502).json({
      message: error.statusCode
        ? error.message
        : "The payment order could not be created.",
    });
  }
};
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body || {};

    if (!hasValidSignature(orderId, paymentId, signature)) {
      return res.status(400).json({ message: "Invalid payment signature." });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: orderId,
      userId: req.userId,
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment order not found." });
    }

    if (payment.status === "paid") {
      const user = await User.findById(req.userId);
      return res.json({ success: true, message: "Payment already processed.", user });
    }

    const razorpayPayment = await getRazorpay().payments.fetch(paymentId);
    const expectedAmount = payment.amount * 100;

    if (
      razorpayPayment.order_id !== orderId ||
      razorpayPayment.amount !== expectedAmount ||
      razorpayPayment.currency !== payment.currency ||
      razorpayPayment.status !== "captured"
    ) {
      return res.status(409).json({
        message: "Payment has not been captured with the expected amount.",
      });
    }

    // The payment id stored on the user makes the credit grant idempotent even
    // when the verification endpoint is called concurrently or retried.
    await User.updateOne(
      { _id: req.userId, creditedPayments: { $ne: payment._id } },
      {
        $inc: { aiCredits: payment.aiCredits },
        $push: { creditedPayments: payment._id },
      },
    );

    payment.status = "paid";
    payment.razorpayPaymentId = paymentId;
    await payment.save();

    const user = await User.findById(req.userId);
    return res.json({
      success: true,
      message: "Payment verified and credits added.",
      user,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return res.status(error.statusCode || 502).json({
      message: error.statusCode
        ? error.message
        : "The payment could not be verified.",
    });
  }
};
