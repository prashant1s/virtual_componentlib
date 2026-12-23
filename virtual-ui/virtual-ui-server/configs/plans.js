export const PAYMENT_PLANS = Object.freeze({
  pro_200: Object.freeze({
    id: "pro_200",
    name: "Pro",
    amount: 99,
    currency: "INR",
    aiCredits: 200,
  }),
});

export const getPaymentPlan = (planId) => PAYMENT_PLANS[planId] || null;

