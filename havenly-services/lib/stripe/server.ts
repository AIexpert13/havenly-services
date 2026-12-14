import Stripe from "stripe";

let stripe: Stripe | null = null;

export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  if (!stripe) stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripe;
}

export const HAVENLY_COMMISSION_BPS = 1200;
export const HAVENLY_MONTHLY_PRICE_PENCE = 1999;
export const HAVENLY_SETUP_FEE_PENCE = 4900;
