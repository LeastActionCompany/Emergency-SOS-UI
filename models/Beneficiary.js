import mongoose from "mongoose";

const beneficiarySchema = new mongoose.Schema({
  name: String,
  age: Number,
  medicalCondition: String,
  diapersPerMonth: Number,
  photo: String,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Caretaker"
  }
});

const Beneficiary = mongoose.model("Beneficiary", beneficiarySchema);

export default Beneficiary; // ✅ IMPORTANT