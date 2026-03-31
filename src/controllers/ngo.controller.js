import { httpError } from "../common/utils/http-error.js";

export async function registerNgo(req, res) {
  const { NgoProfile } = req.ctx;
  const profile = await NgoProfile.findOneAndUpdate(
    { userId: req.user.sub },
    {
      ...req.body,
      documents: req.body.documents || [],
      isApproved: false,
    },
    { returnDocument: "after", upsert: true },
  );

  res.status(201).json(profile);
}

export async function uploadNgoDocuments(req, res) {
  const { NgoProfile } = req.ctx;
  const incomingDocuments = [
    ...(req.body.documents || []),
    ...(req.file ? [req.file.path] : []),
  ];

  const profile = await NgoProfile.findOneAndUpdate(
    { userId: req.user.sub },
    { $addToSet: { documents: { $each: incomingDocuments } } },
    { returnDocument: "after" },
  );

  if (!profile) {
    throw httpError(404, "NGO profile not found");
  }

  res.json(profile);
}

export async function updateNgoNeeds(req, res) {
  const { NgoProfile } = req.ctx;
  const profile = await NgoProfile.findOneAndUpdate({ userId: req.user.sub }, req.body, {
    returnDocument: "after",
  });

  if (!profile) {
    throw httpError(404, "NGO profile not found");
  }

  res.json(profile);
}

export async function getNgoDashboard(req, res) {
  const { NgoProfile } = req.ctx;
  const profile = await NgoProfile.findOne({ userId: req.user.sub }).lean();

  if (!profile) {
    throw httpError(404, "NGO profile not found");
  }

  res.json({
    profile,
    metrics: {
      approved: profile.isApproved,
      documentsUploaded: profile.documents.length,
      supportedRegions: profile.supportedRegions.length,
      monthlyNeedEstimate: profile.monthlyNeedEstimate,
    },
  });
}
