import Beneficiary from "../models/Beneficiary.js";
import Caretaker from "../models/CaretakerorNGO.js";

export const createCaretaker = async (req, res) => {
  try {
    const caretaker = new Caretaker(req.body);
    await caretaker.save();

    res.status(201).json({
      message: "Caretaker created",
      data: caretaker
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// ➕ Add Beneficiary
export const addBeneficiary = async (req, res) => {
  try {
    const { name, age, medicalCondition, diapersPerMonth } = req.body;

    const beneficiary = new Beneficiary({
      name,
      age,
      medicalCondition,
      diapersPerMonth,
      photo: req.file ? req.file.path : null,
      createdBy: req.user.id
    });

    await beneficiary.save();

    res.status(201).json({
      message: "Beneficiary added successfully",
      data: beneficiary
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


// 📄 Upload Documents
export const uploadDocuments = async (req, res) => {
  try {
    const caretaker = await Caretaker.findById(req.user.id);

    if (!caretaker) {
      return res.status(404).json({ message: "Caretaker not found" });
    }

    caretaker.documents.push({
      docType: req.body.docType,
      fileUrl: req.file.path
    });

    await caretaker.save();

    res.json({ message: "Document uploaded" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


// 🔄 Update Beneficiary
export const updateBeneficiary = async (req, res) => {
  try {
    const { id } = req.params;

    const updated = await Beneficiary.findByIdAndUpdate(
      id,
      req.body,
      { new: true }
    );

    res.json({
      message: "Updated successfully",
      data: updated
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


// 📋 Get My Beneficiaries
export const getMyBeneficiaries = async (req, res) => {
  try {
    const data = await Beneficiary.find({
      createdBy: req.user.id
    });

    res.json(data);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};