import crypto from "node:crypto";
import Razorpay from "razorpay";
import { getEnv } from "../config/env.js";
import { httpError } from "../common/utils/http-error.js";

let razorpayClient;

export function isRazorpayConfigured() {
  const env = getEnv();
  return Boolean(env.razorpayKeyId && env.razorpayKeySecret);
}

export function getRazorpayClient() {
  const env = getEnv();

  if (!isRazorpayConfigured()) {
    throw httpError(500, "Razorpay is not configured");
  }

  if (!razorpayClient) {
    razorpayClient = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }

  return razorpayClient;
}

export function toSubunits(amount, currency = "INR") {
  if (currency !== "INR") {
    return Math.round(Number(amount));
  }

  return Math.round(Number(amount) * 100);
}

export async function createRazorpayOrder({ amount, currency = "INR", receipt, notes }) {
  const client = getRazorpayClient();

  return client.orders.create({
    amount: toSubunits(amount, currency),
    currency,
    receipt,
    notes,
  });
}

export function verifyRazorpayPaymentSignature({
  orderId,
  paymentId,
  signature,
}) {
  const env = getEnv();
  const digest = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  return digest === signature;
}

export function verifyRazorpayWebhookSignature(rawBody, signature) {
  const env = getEnv();

  if (!env.razorpayWebhookSecret) {
    return false;
  }

  const digest = crypto
    .createHmac("sha256", env.razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");

  return digest === signature;
}
