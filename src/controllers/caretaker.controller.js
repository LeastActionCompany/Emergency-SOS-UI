import { httpError } from "../common/utils/http-error.js";

export async function upsertCaretakerProfile(req, res) {
  const { CaretakerProfile } = req.ctx;
  const profile = await CaretakerProfile.findOneAndUpdate(
    { userId: req.user.sub },
    { ...req.body, verified: false },
    { returnDocument: "after", upsert: true },
  );

  res.status(201).json(profile);
}

export async function getCaretakerProfile(req, res) {
  const { CaretakerProfile } = req.ctx;
  const profile = await CaretakerProfile.findOne({ userId: req.user.sub });

  if (!profile) {
    throw httpError(404, "Caretaker profile not found");
  }

  res.json(profile);
}
