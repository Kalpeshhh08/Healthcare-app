const mongoose = require("mongoose");
const Prescription = require("../models/prescription");
const Doctor = require("../models/doctor");
const Connection = require("../models/connection");
const Appointment = require("../models/appointment");
const {
  getEffectiveRole,
  getAuthorizedDoctor,
} = require("../utils/doctorAccess");

// Helper: verify the requesting user is an active, approved doctor.
async function getAuthorizedDoctorForPrescription(userEmail) {
  return getAuthorizedDoctor(userEmail);
}

// Helper: check whether a patient is connected to a doctor (My Patient relationship).
async function isPatientConnectedToDoctor(doctorId, patientId) {
  const connection = await Connection.findOne({
    doctorId,
    patientId,
  }).lean();
  return Boolean(connection);
}

// POST /prescription/create — Doctor creates/issues a prescription for a connected patient.
async function handleCreatePrescription(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "doctor") {
      return res.status(403).json({
        error: "Only authenticated doctors can create prescriptions.",
      });
    }

    const doctor = await getAuthorizedDoctorForPrescription(req.user.email);
    if (!doctor) {
      return res.status(403).json({
        error: "An active, approved doctor profile is required.",
      });
    }

    const {
      patientId,
      appointmentId,
      diagnosis,
      symptoms,
      medicines,
      instructions,
      followUpDate,
      submissionKey,
    } = req.body || {};

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ error: "Valid patient ID is required." });
    }
    if (!diagnosis || typeof diagnosis !== "string" || !diagnosis.trim()) {
      return res.status(400).json({ error: "Diagnosis is required." });
    }
    if (!Array.isArray(medicines) || medicines.length === 0) {
      return res
        .status(400)
        .json({ error: "At least one medicine is required." });
    }
    if (!submissionKey || typeof submissionKey !== "string" || !submissionKey.trim()) {
      return res.status(400).json({ error: "A prescription submission key is required." });
    }

    const existing = await Prescription.findOne({
      doctorId: doctor._id,
      submissionKey: submissionKey.trim(),
    }).lean();
    if (existing) {
      return res.status(200).json({ message: "Prescription was already issued.", prescription: existing });
    }

    // Validate each medicine entry.
    for (const m of medicines) {
      if (
        !m.name ||
        !m.dosage ||
        !m.frequency ||
        !m.duration ||
        typeof m.name !== "string" ||
        typeof m.dosage !== "string" ||
        typeof m.frequency !== "string" ||
        typeof m.duration !== "string"
      ) {
        return res.status(400).json({
          error:
            "Each medicine must have name, dosage, frequency, and duration.",
        });
      }
      m.name = m.name.trim();
      m.dosage = m.dosage.trim();
      m.frequency = m.frequency.trim();
      m.duration = m.duration.trim();
      m.instructions = (m.instructions || "").trim();
    }

    // Authorization: patient must be connected to this doctor.
    const connected = await isPatientConnectedToDoctor(
      doctor._id,
      patientId
    );
    if (!connected) {
      return res.status(403).json({
        error:
          "You can only create prescriptions for patients in your My Patient list.",
      });
    }

    // Optional: verify appointment belongs to this doctor and patient.
    let apptRef = null;
    if (appointmentId) {
      if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
        return res.status(400).json({ error: "Invalid appointment ID." });
      }
      const appointment = await Appointment.findOne({
        _id: appointmentId,
        doctorId: doctor._id,
        patientId,
      }).lean();
      if (!appointment) {
        return res.status(404).json({
          error:
            "Appointment not found or not associated with this doctor/patient.",
        });
      }
      apptRef = appointment._id;
    }

    const prescription = await Prescription.create({
      patientId,
      doctorId: doctor._id,
      appointmentId: apptRef,
      diagnosis: diagnosis.trim(),
      symptoms: (symptoms || "").trim(),
      medicines,
      instructions: (instructions || "").trim(),
      followUpDate: followUpDate || "",
      issueDate: new Date(),
      submissionKey: submissionKey.trim(),
      auditTrail: [{ action: "issued", actorDoctorId: doctor._id }],
    });

    return res.status(201).json({
      message: "Prescription issued successfully.",
      prescription: {
        _id: prescription._id,
        patientId: prescription.patientId,
        doctorId: prescription.doctorId,
        appointmentId: prescription.appointmentId,
        diagnosis: prescription.diagnosis,
        symptoms: prescription.symptoms,
        medicines: prescription.medicines,
        instructions: prescription.instructions,
        followUpDate: prescription.followUpDate,
        issueDate: prescription.issueDate,
        createdAt: prescription.createdAt,
        updatedAt: prescription.updatedAt,
      },
    });
  } catch (err) {
    if (err?.code === 11000 && req.body?.submissionKey) {
      const doctor = await getAuthorizedDoctorForPrescription(req.user.email);
      const existing = doctor && await Prescription.findOne({ doctorId: doctor._id, submissionKey: req.body.submissionKey.trim() }).lean();
      if (existing) return res.status(200).json({ message: "Prescription was already issued.", prescription: existing });
    }
    if (err?.name === "ValidationError" || err?.name === "CastError") {
      return res.status(400).json({ error: "Invalid prescription data." });
    }
    console.error("Create prescription failed:", err.message);
    return res.status(500).json({ error: "Failed to create prescription." });
  }
}

// GET /prescription/doctor — Doctor's issued prescriptions (newest first).
async function handleDoctorPrescriptions(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "doctor") {
      return res.status(403).json({
        error: "Only doctors can view their issued prescriptions.",
      });
    }

    const doctor = await getAuthorizedDoctorForPrescription(req.user.email);
    if (!doctor) {
      return res.status(403).json({
        error: "An active, approved doctor profile is required.",
      });
    }

    const prescriptions = await Prescription.find({ doctorId: doctor._id })
      .populate("patientId", "name age email")
      .populate("appointmentId", "appointmentDate appointmentTime visitReason")
      .sort({ issueDate: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      count: prescriptions.length,
      doctorId: doctor._id,
      prescriptions,
    });
  } catch (err) {
    console.error("Fetch doctor prescriptions failed:", err.message);
    return res.status(500).json({ error: "Failed to fetch prescriptions." });
  }
}

// GET /prescription/patient — Patient's prescriptions (grouped by doctor, newest first).
async function handlePatientPrescriptions(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "patient") {
      return res.status(403).json({
        error: "Only patients can view their prescriptions.",
      });
    }

    const prescriptions = await Prescription.find({ patientId: req.user._id })
      .populate("doctorId", "name specialist clinicName registrationNumber")
      .populate("appointmentId", "appointmentDate appointmentTime")
      .sort({ issueDate: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      count: prescriptions.length,
      patientId: req.user._id,
      prescriptions,
    });
  } catch (err) {
    console.error("Fetch patient prescriptions failed:", err.message);
    return res.status(500).json({ error: "Failed to fetch prescriptions." });
  }
}

// GET /prescription/patient-doctors — Doctors who have issued prescriptions to this patient.
async function handlePatientDoctorsWithPrescriptions(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "patient") {
      return res.status(403).json({
        error: "Only patients can view their prescription doctors.",
      });
    }

    const prescriptions = await Prescription.find({ patientId: req.user._id })
      .populate("doctorId", "name specialist clinicName registrationNumber")
      .sort({ issueDate: -1, createdAt: -1 })
      .lean();

    // Group by doctor.
    const doctorMap = new Map();
    for (const p of prescriptions) {
      const d = p.doctorId;
      if (!d) continue;
      const key = String(d._id);
      if (!doctorMap.has(key)) {
        doctorMap.set(key, {
          _id: d._id,
          name: d.name,
          specialist: d.specialist,
          clinicName: d.clinicName,
          registrationNumber: d.registrationNumber || "",
          prescriptionCount: 0,
          latestIssueDate: null,
        });
      }
      const entry = doctorMap.get(key);
      entry.prescriptionCount += 1;
      const issueDate = new Date(p.issueDate || p.createdAt);
      if (
        !entry.latestIssueDate ||
        issueDate > new Date(entry.latestIssueDate)
      ) {
        entry.latestIssueDate = p.issueDate;
      }
    }

    const doctors = Array.from(doctorMap.values()).sort(
      (a, b) =>
        new Date(b.latestIssueDate || 0) - new Date(a.latestIssueDate || 0)
    );

    return res.status(200).json({
      count: doctors.length,
      patientId: req.user._id,
      doctors,
    });
  } catch (err) {
    console.error("Fetch patient prescription doctors failed:", err.message);
    return res.status(500).json({
      error: "Failed to fetch prescription doctors.",
    });
  }
}

// GET /prescription/patient/doctor/:doctorId — one patient's prescriptions
// from one prescribing doctor. The patient identity always comes from JWT.
async function handlePatientDoctorPrescriptions(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "patient") {
      return res.status(403).json({ error: "Only patients can view prescriptions." });
    }
    const { doctorId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(doctorId)) {
      return res.status(404).json({ error: "Doctor not found." });
    }
    const prescriptions = await Prescription.find({
      patientId: req.user._id,
      doctorId,
    })
      .populate("doctorId", "name specialist clinicName registrationNumber")
      .populate("appointmentId", "appointmentDate appointmentTime")
      .sort({ issueDate: -1, createdAt: -1 })
      .lean();
    return res.status(200).json({ count: prescriptions.length, prescriptions });
  } catch (err) {
    console.error("Fetch patient doctor prescriptions failed:", err.message);
    return res.status(500).json({ error: "Failed to fetch prescriptions." });
  }
}

// GET /prescription/:id — Individual prescription (patient owner or doctor owner).
async function handleGetPrescription(req, res) {
  try {
    const role = await getEffectiveRole(req.user.email);
    if (role !== "patient" && role !== "doctor") {
      return res.status(403).json({
        error: "Only patients and doctors can view prescriptions.",
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: "Prescription not found." });
    }

    const prescription = await Prescription.findById(id)
      .populate("patientId", "name age email")
      .populate("doctorId", "name specialist clinicName registrationNumber")
      .populate("appointmentId", "appointmentDate appointmentTime visitReason")
      .lean();

    if (!prescription) {
      return res.status(404).json({ error: "Prescription not found." });
    }

    if (role === "patient") {
      if (String(prescription.patientId._id) !== String(req.user._id)) {
        return res
          .status(403)
          .json({ error: "You can only view your own prescriptions." });
      }
    } else {
      const doctor = await getAuthorizedDoctorForPrescription(req.user.email);
      if (
        !doctor ||
        String(prescription.doctorId._id) !== String(doctor._id)
      ) {
        return res.status(403).json({
          error: "You can only view prescriptions you issued.",
        });
      }
    }

    return res.status(200).json({ prescription });
  } catch (err) {
    console.error("Get prescription failed:", err.message);
    return res.status(500).json({ error: "Failed to get prescription." });
  }
}

module.exports = {
  handleCreatePrescription,
  handleDoctorPrescriptions,
  handlePatientPrescriptions,
  handlePatientDoctorsWithPrescriptions,
  handlePatientDoctorPrescriptions,
  handleGetPrescription,
};
