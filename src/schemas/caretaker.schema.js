import mongoose from "mongoose";

const { Schema } = mongoose;

export const caretakerProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    relationType: { type: String, required: true },
    patientCount: { type: Number, required: true, min: 1 },
    idProof: String,
    address: { type: String, required: true },
    verified: { type: Boolean, default: false },
    documents: {
      type: [
        {
          docType: String,
          fileUrl: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);
