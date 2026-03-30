import mongoose from "mongoose";

const caretakerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  phone: String,

  role: {
    type: String,
    enum: ["ngo", "caretaker"],
    required: true
  },

  organizationName: String,

  documents: [
    {
      docType: String,
      fileUrl: String
    }
  ]
}, { timestamps: true });

const Caretaker = mongoose.model("Caretaker", caretakerSchema);

export default Caretaker;