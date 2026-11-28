const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, default: "" },
  },
  { _id: true }
);

const prescriptionSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "doctor",
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "appointment",
      index: true,
    },
    diagnosis: { type: String, required: true, trim: true },
    symptoms: { type: String, trim: true, default: "" },
    medicines: [medicineSchema],
    instructions: { type: String, trim: true, default: "" },
    followUpDate: { type: String, match: /^\d{4}-\d{2}-\d{2}$/ },
    issueDate: { type: Date, default: Date.now },
    submissionKey: { type: String, trim: true, maxlength: 100 },
    auditTrail: [
      {
        action: { type: String, required: true },
        actorDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: "doctor", required: true },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

prescriptionSchema.index({ patientId: 1, issueDate: -1 });
prescriptionSchema.index({ doctorId: 1, issueDate: -1 });
prescriptionSchema.index(
  { doctorId: 1, submissionKey: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("prescription", prescriptionSchema);
