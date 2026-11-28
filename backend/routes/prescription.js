const express = require("express");
const {
  handleCreatePrescription,
  handleDoctorPrescriptions,
  handlePatientPrescriptions,
  handlePatientDoctorsWithPrescriptions,
  handlePatientDoctorPrescriptions,
  handleGetPrescription,
} = require("../controllers/prescription");
const { restrictToLoggedinUserOnly } = require("../middlewares/auth");

const router = express.Router();

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Doctor creates a prescription for a connected patient.
router.post("/create", restrictToLoggedinUserOnly, handleCreatePrescription);

// Doctor's issued prescriptions (newest first).
router.get("/doctor", restrictToLoggedinUserOnly, handleDoctorPrescriptions);

// Patient's prescriptions (newest first).
router.get("/patient", restrictToLoggedinUserOnly, handlePatientPrescriptions);

// Doctors who have issued prescriptions to this patient.
router.get(
  "/patient-doctors",
  restrictToLoggedinUserOnly,
  handlePatientDoctorsWithPrescriptions
);

router.get(
  "/patient/doctor/:doctorId",
  restrictToLoggedinUserOnly,
  handlePatientDoctorPrescriptions
);

// Individual prescription (patient owner or doctor owner).
router.get("/:id", restrictToLoggedinUserOnly, handleGetPrescription);

module.exports = router;
