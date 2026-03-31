import { createApp } from "../src/app.js";
import { connectDatabase } from "../src/config/database.js";
import { getEnv } from "../src/config/env.js";
import {
  Beneficiary,
  CaretakerProfile,
  Delivery,
  Donation,
  NgoProfile,
  OtpToken,
  Reward,
  Role,
  User,
  WebhookEvent,
  mongoose,
} from "../src/models/index.js";
import { bcrypt, signTokens } from "../src/common/middleware/auth.js";
import { issueOtp } from "../src/services/otp.service.js";

const env = getEnv();
const runId = Date.now();
const port = 4023;
const baseUrl = `http://127.0.0.1:${port}`;
const results = [];

const created = {
  userIds: [],
  beneficiaryIds: [],
  donationIds: [],
  deliveryIds: [],
  profileIds: [],
};

function aliasEmail(label) {
  const base = env.smtpUser || `localtest.${runId}@example.com`;
  const [local, domain] = base.split("@");
  if (!domain) {
    return `${label}.${runId}@example.com`;
  }

  return `${local}+ngo-la-${label}-${runId}@${domain}`;
}

function pushId(bucket, id) {
  if (id) {
    created[bucket].push(String(id));
  }
}

async function request(path, { method = "GET", token, json, form, expected } = {}) {
  const headers = {};
  let body;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (json) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }

  if (form) {
    body = form;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body,
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  const pass = Array.isArray(expected)
    ? expected.includes(response.status)
    : expected === undefined
      ? response.ok
      : response.status === expected;

  results.push({
    path,
    method,
    status: response.status,
    pass,
  });

  if (!pass) {
    throw new Error(`${method} ${path} returned ${response.status}: ${text}`);
  }

  return { status: response.status, body: parsed };
}

async function cleanup() {
  await WebhookEvent.deleteMany({
    $or: [
      { donationId: { $in: created.donationIds } },
      { eventId: { $regex: `ngo-la-${runId}` } },
    ],
  });
  await Delivery.deleteMany({ _id: { $in: created.deliveryIds } });
  await Donation.deleteMany({ _id: { $in: created.donationIds } });
  await Beneficiary.deleteMany({ _id: { $in: created.beneficiaryIds } });
  await NgoProfile.deleteMany({ userId: { $in: created.userIds } });
  await CaretakerProfile.deleteMany({ userId: { $in: created.userIds } });
  await Reward.deleteMany({ donorId: { $in: created.userIds } });
  await OtpToken.deleteMany({ userId: { $in: created.userIds } });
  await User.deleteMany({ _id: { $in: created.userIds } });
}

async function main() {
  await connectDatabase(env.mongoUri);

  const password = "Pass@123";
  const passwordHash = await bcrypt.hash(password, 10);

  const adminUser = await User.create({
    fullName: "Local Admin",
    email: aliasEmail("admin"),
    password: passwordHash,
    role: Role.ADMIN,
    isVerified: true,
  });
  const donorUser = await User.create({
    fullName: "Local Donor",
    email: aliasEmail("donor"),
    password: passwordHash,
    role: Role.DONOR,
    isVerified: true,
  });
  const resetUser = await User.create({
    fullName: "Reset User",
    email: aliasEmail("reset"),
    password: passwordHash,
    role: Role.DONOR,
    isVerified: true,
  });
  const ngoUser = await User.create({
    fullName: "Local NGO User",
    email: aliasEmail("ngo"),
    password: passwordHash,
    role: Role.NGO,
    isVerified: true,
  });
  const caretakerUser = await User.create({
    fullName: "Local Caretaker User",
    email: aliasEmail("caretaker"),
    password: passwordHash,
    role: Role.CARETAKER,
    isVerified: true,
  });

  [adminUser, donorUser, resetUser, ngoUser, caretakerUser].forEach((user) =>
    pushId("userIds", user._id),
  );

  const ngoProfile = await NgoProfile.create({
    userId: ngoUser._id,
    ngoName: `Local NGO ${runId}`,
    registrationNumber: `NGO-${runId}`,
    address: "NGO Street",
    city: "Chennai",
    state: "Tamil Nadu",
    documents: [],
  });
  const caretakerProfile = await CaretakerProfile.create({
    userId: caretakerUser._id,
    relationType: "Parent",
    patientCount: 1,
    address: "Caretaker Street",
  });
  pushId("profileIds", ngoProfile._id);
  pushId("profileIds", caretakerProfile._id);

  const seedBeneficiary = await Beneficiary.create({
    createdByUserId: ngoUser._id,
    ngoId: ngoProfile._id,
    fullName: `Seed Beneficiary ${runId}`,
    age: 8,
    gender: "FEMALE",
    medicalCondition: "Special care",
    story: "Smoke test beneficiary",
    diaperNeededPerMonth: 40,
    currentCollected: 0,
    requiredAmount: 2000,
    status: "DRAFT",
  });
  pushId("beneficiaryIds", seedBeneficiary._id);

  const adminToken = signTokens(adminUser).accessToken;
  const ngoToken = signTokens(ngoUser).accessToken;
  const caretakerToken = signTokens(caretakerUser).accessToken;

  const app = createApp();
  const server = await new Promise((resolve) => {
    const instance = app.listen(port, () => resolve(instance));
  });

  try {
    await request("/api/v1", { expected: 200 });
    await request("/api/v1/health", { expected: 200 });
    await request("/docs-json", { expected: 200 });

    const login = await request("/api/v1/auth/login", {
      method: "POST",
      json: {
        identifier: donorUser.email,
        password,
      },
      expected: 200,
    });
    const donorAccessToken = login.body.accessToken;
    const donorRefreshToken = login.body.refreshToken;

    await request("/api/v1/auth/refresh-token", {
      method: "POST",
      json: { refreshToken: donorRefreshToken },
      expected: 200,
    });

    const signup = await request("/api/v1/auth/signup", {
      method: "POST",
      json: {
        fullName: "Signup User",
        email: aliasEmail("signup"),
        password,
      },
      expected: 201,
    });
    pushId("userIds", signup.body.user?._id);

    await request("/api/v1/auth/send-otp", {
      method: "POST",
      json: {
        identifier: aliasEmail("sendotp"),
        purpose: "LOGIN",
      },
      expected: 200,
    });

    const verifyEmail = aliasEmail("verify");
    const verifyOtp = await issueOtp({
      identifier: verifyEmail,
      purpose: "LOGIN",
    });
    const verifyResponse = await request("/api/v1/auth/verify-otp", {
      method: "POST",
      json: {
        identifier: verifyEmail,
        otp: verifyOtp.otp,
        purpose: "LOGIN",
        fullName: "OTP Login User",
      },
      expected: 200,
    });
    pushId("userIds", verifyResponse.body.user?._id);

    await request("/api/v1/auth/forgot-password", {
      method: "POST",
      json: {
        identifier: donorUser.email,
      },
      expected: 200,
    });

    const resetOtp = await issueOtp({
      identifier: resetUser.email,
      purpose: "PASSWORD_RESET",
      userId: resetUser._id,
    });
    await request("/api/v1/auth/reset-password", {
      method: "POST",
      json: {
        identifier: resetUser.email,
        otp: resetOtp.otp,
        newPassword: password,
      },
      expected: 200,
    });

    await request("/api/v1/auth/google-login", {
      method: "POST",
      json: { idToken: "invalid-google-token" },
      expected: [400, 401, 500],
    });

    await request("/api/v1/users/me", {
      token: donorAccessToken,
      expected: 200,
    });

    await request("/api/v1/ngo/register", {
      method: "POST",
      token: ngoToken,
      json: {
        ngoName: `Updated NGO ${runId}`,
        registrationNumber: `NGO-UP-${runId}`,
        address: "Updated NGO Street",
        city: "Madurai",
        state: "Tamil Nadu",
      },
      expected: 201,
    });

    const ngoDocForm = new FormData();
    ngoDocForm.append("file", new Blob(["ngo-doc"], { type: "text/plain" }), "ngo-doc.txt");
    await request("/api/v1/ngo/upload-documents", {
      method: "POST",
      token: ngoToken,
      form: ngoDocForm,
      expected: 200,
    });

    await request("/api/v1/ngo/update-needs", {
      method: "PUT",
      token: ngoToken,
      json: {
        monthlyNeedEstimate: 2500,
        supportedRegions: ["Chennai", "Madurai"],
        notes: "Smoke test needs update",
      },
      expected: 200,
    });

    await request("/api/v1/ngo/dashboard", {
      token: ngoToken,
      expected: 200,
    });

    await request("/api/v1/caretaker/profile", {
      method: "POST",
      token: caretakerToken,
      json: {
        relationType: "Parent",
        patientCount: 2,
        address: "Updated caretaker address",
      },
      expected: 201,
    });

    await request("/api/v1/caretaker/profile", {
      token: caretakerToken,
      expected: 200,
    });

    const createdBeneficiary = await request("/api/v1/beneficiaries", {
      method: "POST",
      token: ngoToken,
      json: {
        fullName: `Route Beneficiary ${runId}`,
        age: 6,
        gender: "MALE",
        medicalCondition: "Support needed",
        story: "Created through route",
        diaperNeededPerMonth: 30,
        requiredAmount: 1500,
      },
      expected: 201,
    });
    pushId("beneficiaryIds", createdBeneficiary.body._id);

    await request("/api/v1/beneficiaries", {
      token: donorAccessToken,
      expected: 200,
    });

    await request(`/api/v1/beneficiaries/${createdBeneficiary.body._id}`, {
      token: donorAccessToken,
      expected: 200,
    });

    await request(`/api/v1/beneficiaries/${createdBeneficiary.body._id}`, {
      method: "PUT",
      token: ngoToken,
      json: {
        story: "Updated through route",
        requiredAmount: 1600,
      },
      expected: 200,
    });

    const manualDonation = await request("/api/v1/donations/create", {
      method: "POST",
      token: donorAccessToken,
      json: {
        beneficiaryId: seedBeneficiary._id,
        amount: 250,
        currency: "INR",
        gateway: "MANUAL",
        paymentId: `manual_${runId}`,
      },
      expected: 201,
    });
    pushId("donationIds", manualDonation.body._id);

    const recurringDonation = await request("/api/v1/donations/recurring", {
      method: "POST",
      token: donorAccessToken,
      json: {
        beneficiaryId: seedBeneficiary._id,
        amount: 300,
        currency: "INR",
        recurringIntervalDays: 30,
        gateway: "MANUAL",
      },
      expected: 201,
    });
    pushId("donationIds", recurringDonation.body._id);

    await request("/api/v1/donations/history", {
      token: donorAccessToken,
      expected: 200,
    });

    const paymentIntent = await request("/api/v1/payments/create-intent", {
      method: "POST",
      token: donorAccessToken,
      json: {
        beneficiaryId: seedBeneficiary._id,
        amount: 450,
        currency: "INR",
        message: "Smoke payment",
      },
      expected: 201,
    });
    pushId("donationIds", paymentIntent.body.donationId);

    await request("/api/v1/payments/verify", {
      method: "POST",
      token: donorAccessToken,
      json: {
        donationId: paymentIntent.body.donationId,
        razorpay_order_id: paymentIntent.body.orderId,
        razorpay_payment_id: `pay_${runId}`,
        razorpay_signature: "invalid_signature",
      },
      expected: 400,
    });

    const delivery = await request("/api/v1/delivery/create", {
      method: "POST",
      token: adminToken,
      json: {
        donationId: manualDonation.body._id,
        beneficiaryId: seedBeneficiary._id,
        status: "PENDING",
      },
      expected: 201,
    });
    pushId("deliveryIds", delivery.body._id);

    await request(`/api/v1/delivery/update-status/${delivery.body._id}`, {
      method: "PUT",
      token: adminToken,
      json: {
        status: "DISPATCHED",
        remarks: "Dispatched for test",
      },
      expected: 200,
    });

    await request(`/api/v1/delivery/tracking/${delivery.body._id}`, {
      token: donorAccessToken,
      expected: 200,
    });

    await request(`/api/v1/donations/tracking/${manualDonation.body._id}`, {
      token: donorAccessToken,
      expected: 200,
    });

    await request("/api/v1/rewards/me", {
      token: donorAccessToken,
      expected: 200,
    });

    await request("/api/v1/notifications", {
      token: donorAccessToken,
      expected: 200,
    });

    await request("/api/v1/notifications/test-push", {
      method: "POST",
      token: donorAccessToken,
      expected: 200,
    });

    await request(`/api/v1/reports/transparency/${manualDonation.body._id}`, {
      token: donorAccessToken,
      expected: 200,
    });

    await request("/api/v1/admin/dashboard", {
      token: adminToken,
      expected: 200,
    });

    await request(`/api/v1/admin/verify-beneficiary/${seedBeneficiary._id}`, {
      method: "PUT",
      token: adminToken,
      expected: 200,
    });

    await request(`/api/v1/admin/block-user/${signup.body.user._id}`, {
      method: "PUT",
      token: adminToken,
      json: {
        isBlocked: true,
      },
      expected: 200,
    });

    await request("/api/v1/admin/reports", {
      token: adminToken,
      expected: 200,
    });

    await request("/api/v1/admin/donation-analytics", {
      token: adminToken,
      expected: 200,
    });

    const uploadForm = new FormData();
    uploadForm.append("file", new Blob(["upload"], { type: "text/plain" }), "upload.txt");
    await request("/api/v1/uploads", {
      method: "POST",
      token: donorAccessToken,
      form: uploadForm,
      expected: 200,
    });

    await request("/api/v1/payments/webhook", {
      method: "POST",
      json: {
        event: "payment.failed",
        payload: {
          payment: {
            entity: {
              id: `pay_failed_${runId}`,
              order_id: paymentIntent.body.orderId,
            },
          },
        },
      },
      expected: 200,
    });

    const legacyCreate = await request("/api/caretaker", {
      method: "POST",
      json: {
        fullName: "Legacy Caretaker",
        email: aliasEmail("legacy"),
        password,
        role: "caretaker",
        relationType: "Guardian",
        patientCount: 1,
        address: "Legacy address",
      },
      expected: 201,
    });
    pushId("userIds", legacyCreate.body.user?._id);

    const legacyToken = legacyCreate.body.accessToken;
    const legacyBeneficiary = await request("/api/caretaker/beneficiary", {
      method: "POST",
      token: legacyToken,
      form: (() => {
        const form = new FormData();
        form.append("photo", new Blob(["legacy-photo"], { type: "text/plain" }), "legacy.txt");
        form.append("fullName", `Legacy Beneficiary ${runId}`);
        form.append("age", "5");
        form.append("gender", "FEMALE");
        form.append("medicalCondition", "Legacy support");
        form.append("story", "Legacy flow");
        form.append("diaperNeededPerMonth", "25");
        form.append("requiredAmount", "1200");
        return form;
      })(),
      expected: 201,
    });
    pushId("beneficiaryIds", legacyBeneficiary.body.data?._id);

    await request("/api/caretaker/beneficiary", {
      token: legacyToken,
      expected: 200,
    });

    await request(`/api/caretaker/beneficiary/${legacyBeneficiary.body.data._id}`, {
      method: "PUT",
      token: legacyToken,
      json: {
        story: "Legacy beneficiary updated",
      },
      expected: 200,
    });

    const legacyDocForm = new FormData();
    legacyDocForm.append("file", new Blob(["legacy-doc"], { type: "text/plain" }), "legacy-doc.txt");
    legacyDocForm.append("docType", "GENERAL");
    await request("/api/caretaker/documents", {
      method: "POST",
      token: legacyToken,
      form: legacyDocForm,
      expected: 200,
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await cleanup();
    await mongoose.disconnect();
  }

  const passed = results.filter((item) => item.pass).length;
  const failed = results.length - passed;

  console.table(results);
  console.log(
    JSON.stringify(
      {
        passed,
        failed,
        total: results.length,
      },
      null,
      2,
    ),
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch(async (error) => {
  console.error(error);
  try {
    await cleanup();
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
