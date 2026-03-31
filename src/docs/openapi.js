const bearerSecurity = [{ bearerAuth: [] }];

const str = (description, format) => ({
  type: "string",
  ...(description ? { description } : {}),
  ...(format ? { format } : {}),
});

const obj = (properties, required = []) => ({
  type: "object",
  properties,
  ...(required.length ? { required } : {}),
});

const arr = (items) => ({ type: "array", items });

const genericOk = { description: "Success" };

function jsonBody(schema, required = true) {
  return {
    required,
    content: {
      "application/json": {
        schema,
      },
    },
  };
}

function multipartBody(properties, required = []) {
  return {
    required: true,
    content: {
      "multipart/form-data": {
        schema: obj(properties, required),
      },
    },
  };
}

function op(tag, summary, options = {}) {
  return {
    tags: [tag],
    summary,
    ...(options.description ? { description: options.description } : {}),
    ...(options.security ? { security: options.security } : {}),
    ...(options.parameters ? { parameters: options.parameters } : {}),
    ...(options.requestBody ? { requestBody: options.requestBody } : {}),
    responses: options.responses || { 200: genericOk },
  };
}

const idParam = (name = "id") => ({
  in: "path",
  name,
  required: true,
  schema: { type: "string" },
});

const authSuccessSchema = obj({
  accessToken: str(),
  refreshToken: str(),
  verificationRequired: { type: "boolean" },
  otpSent: { type: "boolean" },
  user: { $ref: "#/components/schemas/User" },
});

export const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "Guardian Diaper Express API",
    version: "1.0.0",
    description:
      "API documentation for NGO-LA, including auth, Google OAuth login, donations, payments, admin, and legacy caretaker routes.",
  },
  servers: [{ url: "/", description: "Local server root" }],
  tags: [
    { name: "System" },
    { name: "Auth" },
    { name: "Users" },
    { name: "NGO" },
    { name: "Caretaker" },
    { name: "Beneficiaries" },
    { name: "Donations" },
    { name: "Payments" },
    { name: "Delivery" },
    { name: "Rewards" },
    { name: "Notifications" },
    { name: "Reports" },
    { name: "Admin" },
    { name: "Uploads" },
    { name: "Legacy" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      User: obj({
        _id: str(),
        fullName: str(),
        email: str(undefined, "email"),
        phone: str(),
        role: str(),
        authProvider: str(),
        googleSub: str(),
        profileImage: str(),
        isVerified: { type: "boolean" },
        isBlocked: { type: "boolean" },
        emailVerifiedAt: str(undefined, "date-time"),
        lastLoginAt: str(undefined, "date-time"),
      }),
      SignupRequest: obj(
        {
          fullName: str(),
          email: str(undefined, "email"),
          phone: str(),
          password: str(undefined, "password"),
          role: str(),
          profileImage: str(),
        },
        ["fullName", "password"],
      ),
      LoginRequest: obj(
        {
          identifier: str(),
          password: str(undefined, "password"),
        },
        ["identifier", "password"],
      ),
      GoogleLoginRequest: obj(
        {
          idToken: str("Google ID token from the client"),
          role: str("Optional role for first-time signup"),
        },
        ["idToken"],
      ),
      OtpRequest: obj(
        {
          identifier: str(undefined, "email"),
          purpose: str("EMAIL_VERIFICATION, LOGIN, or PASSWORD_RESET"),
        },
        ["identifier"],
      ),
      VerifyOtpRequest: obj(
        {
          identifier: str(undefined, "email"),
          otp: str(),
          purpose: str(),
          fullName: str(),
        },
        ["identifier", "otp"],
      ),
      ResetPasswordRequest: obj(
        {
          identifier: str(undefined, "email"),
          otp: str(),
          newPassword: str(undefined, "password"),
        },
        ["identifier", "otp", "newPassword"],
      ),
      RefreshTokenRequest: obj({ refreshToken: str() }, ["refreshToken"]),
      NgoProfile: obj({
        _id: str(),
        userId: str(),
        ngoName: str(),
        registrationNumber: str(),
        address: str(),
        city: str(),
        state: str(),
        documents: arr(str()),
        isApproved: { type: "boolean" },
        monthlyNeedEstimate: { type: "number" },
        supportedRegions: arr(str()),
        notes: str(),
      }),
      CaretakerProfile: obj({
        _id: str(),
        userId: str(),
        relationType: str(),
        patientCount: { type: "number" },
        idProof: str(),
        address: str(),
        verified: { type: "boolean" },
      }),
      Beneficiary: obj({
        _id: str(),
        fullName: str(),
        age: { type: "number" },
        gender: str(),
        medicalCondition: str(),
        story: str(),
        diaperNeededPerMonth: { type: "number" },
        currentCollected: { type: "number" },
        requiredAmount: { type: "number" },
        status: str(),
        profilePhoto: str(),
      }),
      Donation: obj({
        _id: str(),
        donorId: str(),
        beneficiaryId: str(),
        amount: { type: "number" },
        currency: str(),
        donationType: str(),
        paymentStatus: str(),
        gateway: str(),
        paymentId: str(),
        razorpayOrderId: str(),
        anonymous: { type: "boolean" },
        paidAt: str(undefined, "date-time"),
      }),
      Delivery: obj({
        _id: str(),
        donationId: str(),
        beneficiaryId: str(),
        status: str(),
        expectedDate: str(undefined, "date-time"),
        deliveredDate: str(undefined, "date-time"),
        proofImage: str(),
        remarks: str(),
      }),
      UploadResponse: obj({
        uploaded: { type: "boolean" },
        originalName: str(),
        mimeType: str(),
        size: { type: "number" },
        storageKey: str(),
      }),
      ErrorResponse: obj({
        statusCode: { type: "integer" },
        path: str(),
        timestamp: str(undefined, "date-time"),
        error: obj({
          message: str(),
          statusCode: { type: "integer" },
        }),
      }),
    },
  },
  paths: {
    "/api/v1": {
      get: op("System", "Get API information"),
    },
    "/api/v1/health": {
      get: op("System", "Get health status"),
    },
    "/api/v1/auth/signup": {
      post: op("Auth", "Sign up with local credentials", {
        requestBody: jsonBody({ $ref: "#/components/schemas/SignupRequest" }),
        responses: { 201: { description: "Created", content: { "application/json": { schema: authSuccessSchema } } } },
      }),
    },
    "/api/v1/auth/login": {
      post: op("Auth", "Login with password", {
        requestBody: jsonBody({ $ref: "#/components/schemas/LoginRequest" }),
        responses: { 200: { description: "OK", content: { "application/json": { schema: authSuccessSchema } } } },
      }),
    },
    "/api/v1/auth/google-login": {
      post: op("Auth", "Login or sign up with Google", {
        description: "Backend verifies the Google ID token against GOOGLE_CLIENT_IDS before authenticating the user.",
        requestBody: jsonBody({ $ref: "#/components/schemas/GoogleLoginRequest" }),
        responses: { 200: { description: "OK", content: { "application/json": { schema: authSuccessSchema } } } },
      }),
    },
    "/api/v1/auth/send-otp": {
      post: op("Auth", "Send email OTP", {
        requestBody: jsonBody({ $ref: "#/components/schemas/OtpRequest" }),
      }),
    },
    "/api/v1/auth/verify-otp": {
      post: op("Auth", "Verify OTP", {
        requestBody: jsonBody({ $ref: "#/components/schemas/VerifyOtpRequest" }),
        responses: { 200: { description: "OK", content: { "application/json": { schema: authSuccessSchema } } } },
      }),
    },
    "/api/v1/auth/forgot-password": {
      post: op("Auth", "Send forgot-password OTP", {
        requestBody: jsonBody(obj({ identifier: str(undefined, "email") }, ["identifier"])),
      }),
    },
    "/api/v1/auth/reset-password": {
      post: op("Auth", "Reset password with OTP", {
        requestBody: jsonBody({ $ref: "#/components/schemas/ResetPasswordRequest" }),
      }),
    },
    "/api/v1/auth/refresh-token": {
      post: op("Auth", "Refresh JWT tokens", {
        requestBody: jsonBody({ $ref: "#/components/schemas/RefreshTokenRequest" }),
        responses: { 200: { description: "OK", content: { "application/json": { schema: authSuccessSchema } } } },
      }),
    },
    "/api/v1/users/me": {
      get: op("Users", "Get current user", { security: bearerSecurity }),
    },
    "/api/v1/ngo/register": {
      post: op("NGO", "Create or update NGO profile", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/NgoProfile" }),
      }),
    },
    "/api/v1/ngo/upload-documents": {
      post: op("NGO", "Upload NGO documents", {
        security: bearerSecurity,
        requestBody: multipartBody({ file: { type: "string", format: "binary" }, documents: arr(str()) }),
      }),
    },
    "/api/v1/ngo/update-needs": {
      put: op("NGO", "Update NGO needs", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/NgoProfile" }),
      }),
    },
    "/api/v1/ngo/dashboard": {
      get: op("NGO", "Get NGO dashboard", { security: bearerSecurity }),
    },
    "/api/v1/caretaker/profile": {
      post: op("Caretaker", "Create or update caretaker profile", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/CaretakerProfile" }),
      }),
      get: op("Caretaker", "Get caretaker profile", { security: bearerSecurity }),
    },
    "/api/v1/beneficiaries": {
      get: op("Beneficiaries", "List beneficiaries", {
        security: bearerSecurity,
        parameters: [
          { in: "query", name: "status", schema: { type: "string" } },
          { in: "query", name: "search", schema: { type: "string" } },
          { in: "query", name: "mine", schema: { type: "string" } },
          { in: "query", name: "page", schema: { type: "integer" } },
          { in: "query", name: "limit", schema: { type: "integer" } },
        ],
      }),
      post: op("Beneficiaries", "Create beneficiary", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/Beneficiary" }),
      }),
    },
    "/api/v1/beneficiaries/{id}": {
      get: op("Beneficiaries", "Get beneficiary by id", {
        security: bearerSecurity,
        parameters: [idParam()],
      }),
      put: op("Beneficiaries", "Update beneficiary", {
        security: bearerSecurity,
        parameters: [idParam()],
        requestBody: jsonBody({ $ref: "#/components/schemas/Beneficiary" }),
      }),
      delete: op("Beneficiaries", "Delete beneficiary", {
        security: bearerSecurity,
        parameters: [idParam()],
      }),
    },
    "/api/v1/donations/create": {
      post: op("Donations", "Create donation record", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/Donation" }),
      }),
    },
    "/api/v1/donations/recurring": {
      post: op("Donations", "Create recurring donation", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/Donation" }),
      }),
    },
    "/api/v1/donations/history": {
      get: op("Donations", "Get donation history", {
        security: bearerSecurity,
        parameters: [
          { in: "query", name: "paymentStatus", schema: { type: "string" } },
          { in: "query", name: "page", schema: { type: "integer" } },
          { in: "query", name: "limit", schema: { type: "integer" } },
        ],
      }),
    },
    "/api/v1/donations/tracking/{id}": {
      get: op("Donations", "Get donation tracking", {
        security: bearerSecurity,
        parameters: [idParam()],
      }),
    },
    "/api/v1/payments/create-intent": {
      post: op("Payments", "Create Razorpay order for donation", {
        security: bearerSecurity,
        requestBody: jsonBody(
          obj(
            {
              beneficiaryId: str(),
              amount: { type: "number" },
              currency: str(),
              donationType: str(),
              anonymous: { type: "boolean" },
              recurringIntervalDays: { type: "number" },
              message: str(),
              purpose: str(),
            },
            ["beneficiaryId", "amount"],
          ),
        ),
      }),
    },
    "/api/v1/payments/verify": {
      post: op("Payments", "Verify Razorpay payment", {
        security: bearerSecurity,
        requestBody: jsonBody(
          obj(
            {
              donationId: str(),
              razorpay_order_id: str(),
              razorpay_payment_id: str(),
              razorpay_signature: str(),
            },
            ["donationId", "razorpay_order_id", "razorpay_payment_id", "razorpay_signature"],
          ),
        ),
      }),
    },
    "/api/v1/payments/webhook": {
      post: op("Payments", "Razorpay webhook", {
        description: "Accepts Razorpay webhook events with raw body signature verification.",
        requestBody: jsonBody(obj({}, []), false),
      }),
    },
    "/api/v1/delivery/create": {
      post: op("Delivery", "Create delivery record", {
        security: bearerSecurity,
        requestBody: jsonBody({ $ref: "#/components/schemas/Delivery" }),
      }),
    },
    "/api/v1/delivery/update-status/{id}": {
      put: op("Delivery", "Update delivery status", {
        security: bearerSecurity,
        parameters: [idParam()],
        requestBody: jsonBody({ $ref: "#/components/schemas/Delivery" }),
      }),
    },
    "/api/v1/delivery/tracking/{id}": {
      get: op("Delivery", "Get delivery tracking", {
        security: bearerSecurity,
        parameters: [idParam()],
      }),
    },
    "/api/v1/rewards/me": {
      get: op("Rewards", "Get my rewards", { security: bearerSecurity }),
    },
    "/api/v1/notifications": {
      get: op("Notifications", "Get notifications", { security: bearerSecurity }),
    },
    "/api/v1/notifications/test-push": {
      post: op("Notifications", "Test push notification", { security: bearerSecurity }),
    },
    "/api/v1/reports/transparency/{donationId}": {
      get: op("Reports", "Get transparency report", {
        security: bearerSecurity,
        parameters: [idParam("donationId")],
      }),
    },
    "/api/v1/admin/dashboard": {
      get: op("Admin", "Get admin dashboard", { security: bearerSecurity }),
    },
    "/api/v1/admin/verify-beneficiary/{id}": {
      put: op("Admin", "Verify beneficiary", {
        security: bearerSecurity,
        parameters: [idParam()],
      }),
    },
    "/api/v1/admin/block-user/{id}": {
      put: op("Admin", "Block or unblock user", {
        security: bearerSecurity,
        parameters: [idParam()],
        requestBody: jsonBody(obj({ isBlocked: { type: "boolean" } })),
      }),
    },
    "/api/v1/admin/reports": {
      get: op("Admin", "Get admin reports", { security: bearerSecurity }),
    },
    "/api/v1/admin/donation-analytics": {
      get: op("Admin", "Get donation analytics", { security: bearerSecurity }),
    },
    "/api/v1/uploads": {
      post: op("Uploads", "Upload a file", {
        security: bearerSecurity,
        requestBody: multipartBody({ file: { type: "string", format: "binary" } }, ["file"]),
        responses: {
          200: {
            description: "Upload result",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UploadResponse" },
              },
            },
          },
        },
      }),
    },
    "/api/caretaker": {
      post: op("Legacy", "Legacy caretaker or NGO registration", {
        requestBody: jsonBody(
          obj({
            name: str(),
            fullName: str(),
            email: str(undefined, "email"),
            phone: str(),
            password: str(undefined, "password"),
            role: str(),
            organizationName: str(),
            ngoName: str(),
            registrationNumber: str(),
            relationType: str(),
            patientCount: { type: "number" },
            address: str(),
            city: str(),
            state: str(),
            notes: str(),
          }),
        ),
      }),
    },
    "/api/caretaker/beneficiary": {
      post: op("Legacy", "Legacy create beneficiary", {
        security: bearerSecurity,
        requestBody: multipartBody({
          photo: { type: "string", format: "binary" },
          fullName: str(),
          name: str(),
          age: { type: "number" },
          gender: str(),
          medicalCondition: str(),
          story: str(),
          diaperNeededPerMonth: { type: "number" },
          diapersPerMonth: { type: "number" },
          requiredAmount: { type: "number" },
        }),
      }),
      get: op("Legacy", "Legacy list my beneficiaries", { security: bearerSecurity }),
    },
    "/api/caretaker/beneficiary/{id}": {
      put: op("Legacy", "Legacy update beneficiary", {
        security: bearerSecurity,
        parameters: [idParam()],
        requestBody: jsonBody({ $ref: "#/components/schemas/Beneficiary" }),
      }),
    },
    "/api/caretaker/documents": {
      post: op("Legacy", "Legacy upload documents", {
        security: bearerSecurity,
        requestBody: multipartBody(
          { file: { type: "string", format: "binary" }, docType: str() },
          ["file"],
        ),
      }),
    },
  },
};
