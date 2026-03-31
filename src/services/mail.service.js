import nodemailer from "nodemailer";
import { getEnv } from "../config/env.js";

let transporter;

const palette = {
  shell: "#f7f3eb",
  panel: "#fffdf8",
  ink: "#203232",
  muted: "#5a6b6b",
  accent: "#d96b2b",
  accentSoft: "#fde6d6",
  forest: "#1f7a69",
  forestSoft: "#dff3ee",
  gold: "#b8891b",
  border: "#eadfce",
};

function buildTransporter() {
  const env = getEnv();

  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    return null;
  }

  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
}

function getTransporter() {
  if (transporter === undefined) {
    transporter = buildTransporter();
  }

  return transporter;
}

function wrapEmail({
  eyebrow,
  title,
  intro,
  body,
  badgeLabel,
  badgeValue,
  footer = "Guardian Diaper keeps every contribution visible and traceable.",
}) {
  return `
    <div style="margin:0;padding:32px 12px;background:${palette.shell};font-family:Segoe UI,Arial,sans-serif;color:${palette.ink}">
      <div style="max-width:640px;margin:0 auto;background:${palette.panel};border:1px solid ${palette.border};border-radius:24px;overflow:hidden;box-shadow:0 16px 40px rgba(32,50,50,0.08)">
        <div style="padding:28px 32px;background:linear-gradient(135deg, ${palette.forest} 0%, ${palette.accent} 100%);color:#fff">
          <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:0.92">${eyebrow}</div>
          <h1 style="margin:12px 0 0;font-size:30px;line-height:1.2">${title}</h1>
          <p style="margin:12px 0 0;font-size:15px;line-height:1.7;color:rgba(255,255,255,0.92)">${intro}</p>
        </div>
        <div style="padding:28px 32px">
          ${
            badgeLabel && badgeValue
              ? `<div style="margin:0 0 24px;padding:16px 18px;border-radius:18px;background:${palette.accentSoft};border:1px solid #f3c9ae">
                  <div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:${palette.accent};font-weight:700">${badgeLabel}</div>
                  <div style="margin-top:8px;font-size:30px;font-weight:800;color:${palette.ink};letter-spacing:4px">${badgeValue}</div>
                </div>`
              : ""
          }
          <div style="font-size:15px;line-height:1.8;color:${palette.ink}">
            ${body}
          </div>
          <div style="margin-top:28px;padding:18px;border-radius:18px;background:${palette.forestSoft};border:1px solid #c8ece3;color:${palette.forest}">
            <strong style="display:block;margin-bottom:6px">Donation Promise</strong>
            <span style="font-size:14px;line-height:1.7">${footer}</span>
          </div>
        </div>
        <div style="padding:18px 32px;background:#fbf7f0;border-top:1px solid ${palette.border};color:${palette.muted};font-size:13px;line-height:1.7">
          Guardian Diaper Donation Network
        </div>
      </div>
    </div>
  `;
}

export function isMailConfigured() {
  return Boolean(getTransporter());
}

export async function verifyMailConfiguration() {
  const client = getTransporter();

  if (!client) {
    return {
      configured: false,
      verified: false,
      reason: "SMTP is not configured",
    };
  }

  try {
    await client.verify();
    return {
      configured: true,
      verified: true,
    };
  } catch (error) {
    return {
      configured: true,
      verified: false,
      reason: error.message,
    };
  }
}

export async function sendMail({ to, subject, html, text, cc, bcc, replyTo }) {
  const env = getEnv();
  const client = getTransporter();

  if (!client) {
    return {
      sent: false,
      reason: "SMTP is not configured",
    };
  }

  try {
    const info = await client.sendMail({
      from: env.smtpFrom,
      to,
      cc,
      bcc,
      replyTo,
      subject,
      text,
      html,
    });

    return {
      sent: true,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
    };
  } catch (error) {
    return {
      sent: false,
      reason: error.message,
    };
  }
}

export async function sendOtpEmail({ to, otp, purpose, expiresInMinutes }) {
  const purposeTitle =
    purpose === "PASSWORD_RESET"
      ? "Reset Your Password"
      : purpose === "LOGIN"
        ? "Approve Your Login"
        : "Verify Your Donation Account";

  return sendMail({
    to,
    subject: `${purposeTitle} | Guardian Diaper`,
    text: `Your OTP is ${otp}. It expires in ${expiresInMinutes} minutes.`,
    html: wrapEmail({
      eyebrow: "Secure Access",
      title: purposeTitle,
      intro:
        "Use this one-time code to continue safely. We use time-limited verification to protect donor, NGO, and caretaker accounts.",
      badgeLabel: "One-Time Password",
      badgeValue: otp,
      body: `
        <p style="margin:0 0 14px">This code will expire in <strong>${expiresInMinutes} minutes</strong>.</p>
        <p style="margin:0">If you did not request this action, you can ignore this email and no changes will be made.</p>
      `,
    }),
  });
}

export async function sendWelcomeEmail({ to, fullName }) {
  return sendMail({
    to,
    subject: "Welcome to Guardian Diaper",
    text: `Hi ${fullName}, your account has been verified successfully.`,
    html: wrapEmail({
      eyebrow: "Welcome Onboard",
      title: `Welcome, ${fullName}`,
      intro:
        "Your account is now verified and ready to support transparent diaper donations for beneficiaries in need.",
      body: `
        <p style="margin:0 0 14px">You can now explore beneficiary profiles, support verified cases, and track impact from your dashboard.</p>
        <p style="margin:0">Thank you for joining a donation flow built around dignity, care, and accountability.</p>
      `,
      footer:
        "Every successful donation, delivery update, and beneficiary milestone can be tracked inside the platform.",
    }),
  });
}

export async function sendDonationInitiatedEmail({
  to,
  donorName,
  amount,
  beneficiaryName,
  orderId,
}) {
  return sendMail({
    to,
    subject: "Your donation checkout is ready",
    text: `Hi ${donorName}, your donation of INR ${amount} for ${beneficiaryName} has been initiated. Order: ${orderId}.`,
    html: wrapEmail({
      eyebrow: "Donation Checkout",
      title: "Your contribution is almost there",
      intro:
        "We created your donation order successfully. Complete the payment to move this support toward the beneficiary.",
      badgeLabel: "Donation Amount",
      badgeValue: `INR ${amount}`,
      body: `
        <p style="margin:0 0 14px">Beneficiary: <strong>${beneficiaryName}</strong></p>
        <p style="margin:0">Order reference: <strong>${orderId}</strong></p>
      `,
      footer:
        "Once payment is confirmed, the donor, receiver side, and admin team will all receive the update.",
    }),
  });
}

export async function sendDonationSuccessEmails({
  donorEmail,
  donorName,
  receiverEmail,
  receiverName,
  adminEmail,
  beneficiaryName,
  amount,
  paymentId,
}) {
  const results = [];

  if (donorEmail) {
    results.push(
      await sendMail({
        to: donorEmail,
        subject: "Donation received with thanks",
        text: `Hi ${donorName}, your donation of INR ${amount} for ${beneficiaryName} was successful. Payment ID: ${paymentId}.`,
        html: wrapEmail({
          eyebrow: "Donor Receipt",
          title: "Your donation made it through",
          intro:
            "Thank you for choosing direct, transparent support. Your payment has been recorded successfully.",
          badgeLabel: "Confirmed Amount",
          badgeValue: `INR ${amount}`,
          body: `
            <p style="margin:0 0 14px">Beneficiary supported: <strong>${beneficiaryName}</strong></p>
            <p style="margin:0">Payment reference: <strong>${paymentId}</strong></p>
          `,
        }),
      }),
    );
  }

  if (receiverEmail) {
    results.push(
      await sendMail({
        to: receiverEmail,
        subject: "A new donation has been received",
        text: `Hi ${receiverName}, a donation of INR ${amount} was received for ${beneficiaryName}. Payment ID: ${paymentId}.`,
        html: wrapEmail({
          eyebrow: "Receiver Alert",
          title: "A beneficiary just received support",
          intro:
            "A confirmed donation has been recorded against one of your beneficiary profiles. You can now continue the next action in the care flow.",
          badgeLabel: "Incoming Support",
          badgeValue: `INR ${amount}`,
          body: `
            <p style="margin:0 0 14px">Beneficiary: <strong>${beneficiaryName}</strong></p>
            <p style="margin:0">Payment reference: <strong>${paymentId}</strong></p>
          `,
        }),
      }),
    );
  }

  if (adminEmail) {
    results.push(
      await sendMail({
        to: adminEmail,
        subject: "Admin update: donation paid",
        text: `Donation paid: INR ${amount} for ${beneficiaryName}. Donor: ${donorName}. Payment ID: ${paymentId}.`,
        html: wrapEmail({
          eyebrow: "Admin Console",
          title: "Donation payment confirmed",
          intro:
            "A donation has moved into the confirmed state. This can now be tracked for transparency, fulfillment, and reporting.",
          badgeLabel: "Confirmed Amount",
          badgeValue: `INR ${amount}`,
          body: `
            <p style="margin:0 0 14px">Donor: <strong>${donorName}</strong></p>
            <p style="margin:0 0 14px">Beneficiary: <strong>${beneficiaryName}</strong></p>
            <p style="margin:0">Payment reference: <strong>${paymentId}</strong></p>
          `,
        }),
      }),
    );
  }

  return results;
}
