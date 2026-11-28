import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import Layout from "../components/Layout";
import { formatApptDate } from "../utils/appointmentDate";
import "./ProviderPages.css";

const API_BASE = "http://localhost:8001";

function authConfig() {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
}

function todayLocalISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export default function CreatePrescription() {
  const { patientId: patientIdFromRoute } = useParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState("form"); // "form" | "preview" | "success"
  const [patient, setPatient] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  // Form state
  const [diagnosis, setDiagnosis] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [appointmentId, setAppointmentId] = useState("");
  const [medicines, setMedicines] = useState([
    { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
  ]);
  const [instructions, setInstructions] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [issueDate] = useState(todayLocalISO());
  const [appointments, setAppointments] = useState([]);
  const [submissionKey] = useState(() =>
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const firstInvalidRef = useRef(null);

  async function loadPatientAndDoctor() {
    setLoading(true);
    setError("");
    try {
      const patientsRes = await axios.get(
        `${API_BASE}/doctor/my-patients`,
        authConfig()
      );
      setDoctor(patientsRes.data?.doctor ?? null);
      const connectedPatient = (patientsRes.data?.patients ?? []).find(
        (p) => String(p.patientId) === String(patientIdFromRoute)
      );
      if (!connectedPatient) {
        setError("This patient is not in your My Patients list.");
        return;
      }
      setPatient(connectedPatient);

      const appointmentRes = await axios.get(`${API_BASE}/appointment/doctor`, authConfig());
      setAppointments(
        (appointmentRes.data?.appointments ?? []).filter(
          (appointment) => String(appointment.patientId?._id ?? appointment.patientId) === String(patientIdFromRoute)
        )
      );
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to load patient details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPatientAndDoctor();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [patientIdFromRoute]);

  function addMedicine() {
    setMedicines([
      ...medicines,
      { name: "", dosage: "", frequency: "", duration: "", instructions: "" },
    ]);
  }

  function removeMedicine(index) {
    setMedicines(medicines.filter((_, i) => i !== index));
  }

  function updateMedicine(index, field, value) {
    const next = [...medicines];
    next[index][field] = value;
    setMedicines(next);
  }

  function validateForm() {
    const nextErrors = {};
    if (!diagnosis.trim()) nextErrors.diagnosis = "Diagnosis is required.";
    if (!medicines.length) nextErrors.medicines = "At least one medicine is required.";
    medicines.forEach((medicine, index) => {
      ["name", "dosage", "frequency", "duration"].forEach((field) => {
        if (!medicine[field].trim()) {
          nextErrors[`medicine-${index}-${field}`] = `${field[0].toUpperCase()}${field.slice(1)} is required.`;
        }
      });
    });
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setError("Please correct the highlighted fields before issuing the prescription.");
      window.requestAnimationFrame(() => firstInvalidRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return false;
    }
    return true;
  }

  function getApiErrors(err) {
    const data = err.response?.data;
    const nextErrors = {};
    Object.entries(data?.errors ?? {}).forEach(([key, value]) => {
      const message = typeof value === "string" ? value : value?.message;
      if (message) nextErrors[key] = message;
    });
    return { message: data?.error ?? "Failed to issue prescription. Please try again.", fieldErrors: nextErrors };
  }

  async function handleIssue(e) {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    setError("");
    setFieldErrors({});
    setNotice("");
    try {
      const res = await axios.post(
        `${API_BASE}/prescription/create`,
        {
          patientId: patient?.patientId || patientIdFromRoute,
          appointmentId: appointmentId || undefined,
          diagnosis: diagnosis.trim(),
          symptoms: symptoms.trim(),
          medicines: medicines.map((m) => ({
            name: m.name.trim(),
            dosage: m.dosage.trim(),
            frequency: m.frequency.trim(),
            duration: m.duration.trim(),
            instructions: m.instructions.trim(),
          })),
          instructions: instructions.trim(),
          followUpDate: followUpDate || undefined,
          submissionKey,
        },
        authConfig()
      );
      setNotice(res.data.message || "Prescription issued successfully.");
      setMode("success");
    } catch (err) {
      const apiError = getApiErrors(err);
      setError(apiError.message);
      setFieldErrors(apiError.fieldErrors);
      window.requestAnimationFrame(() => firstInvalidRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    } finally {
      setSaving(false);
    }
  }

  function handlePreview(e) {
    e.preventDefault();
    if (!validateForm()) return;
    setMode("preview");
    setError("");
  }

  if (loading) {
    return (
      <Layout>
        <div className="provider-page">
          <p className="provider-status" role="status">Loading...</p>
        </div>
      </Layout>
    );
  }

  if (error && !patient) {
    return (
      <Layout>
        <div className="provider-page">
          <div className="provider-error" role="alert">
            <p>{error}</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (mode === "success") {
    return (
      <Layout>
        <div className="provider-page">
          <header className="provider-page-heading">
            <div>
              <span className="provider-eyebrow">PRESCRIPTION ISSUED</span>
              <h1>Prescription Saved</h1>
              <p>The prescription has been issued to the patient.</p>
            </div>
          </header>
          <div className="appointment-empty">
            <h2>✓ Prescription Issued</h2>
            <p>{notice}</p>
            <p>
              The patient can now view and download this prescription from
              their My Prescriptions page.
            </p>
            <button type="button" className="provider-primary-button" onClick={() => navigate("/doctor/prescriptions")}>
              View Issued Prescriptions
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  if (mode === "preview") {
    return (
      <Layout>
        <div className="provider-page">
          <header className="provider-page-heading">
            <div>
              <span className="provider-eyebrow">PRESCRIPTION PREVIEW</span>
              <h1>Review Before Issuing</h1>
              <p>Review all details before issuing the prescription.</p>
            </div>
            <button
              type="button"
              className="provider-primary-button"
              onClick={() => setMode("form")}
            >
              ← Edit
            </button>
          </header>

          {error && <div className="provider-error" role="alert"><p>{error}</p></div>}

          <div className="prescription-preview-card">
            <div className="preview-header">
              <h2>Digital Prescription</h2>
              <span className="preview-id">Prescription ID: Pending</span>
            </div>

            <div className="preview-section">
              <h3>Doctor Information</h3>
              <p><strong>Doctor:</strong> {doctor?.name || "Doctor"}</p>
              <p><strong>Registration:</strong> {doctor?.registrationNumber || "Not available"}</p>
              <p><strong>Issue Date:</strong> {issueDate}</p>
            </div>

            <div className="preview-section">
              <h3>Patient Information</h3>
              <p><strong>Patient:</strong> {patient?.name || "Patient"}</p>
              <p><strong>Patient ID:</strong> {patient?.patientId || patientIdFromRoute}</p>
              {appointmentId && (
                <p><strong>Appointment ID:</strong> {appointmentId}</p>
              )}
            </div>

            <div className="preview-section">
              <h3>Diagnosis</h3>
              <p>{diagnosis}</p>
            </div>

            {symptoms && (
              <div className="preview-section">
                <h3>Clinical Notes</h3>
                <p>{symptoms}</p>
              </div>
            )}

            <div className="preview-section">
              <h3>Medicines ({medicines.length})</h3>
              <ul className="preview-medicine-list">
                {medicines.map((m, i) => (
                  <li key={i}>
                    <strong>{m.name}</strong> - {m.dosage}, {m.frequency}, for {m.duration}
                    {m.instructions && ` (${m.instructions})`}
                  </li>
                ))}
              </ul>
            </div>

            {instructions && (
              <div className="preview-section">
                <h3>Treatment Instructions</h3>
                <p>{instructions}</p>
              </div>
            )}

            {followUpDate && (
              <div className="preview-section">
                <h3>Follow-up Date</h3>
                <p>{followUpDate}</p>
              </div>
            )}
          </div>

          <div className="preview-actions">
            <button
              type="button"
              className="appointment-secondary-button"
              onClick={() => setMode("form")}
            >
              ← Edit
            </button>
            <button
              type="button"
              className="provider-primary-button"
              onClick={handleIssue}
              disabled={saving}
            >
              {saving ? "Issuing..." : "Issue Prescription"}
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  // Form mode
  return (
    <Layout>
      <div className="provider-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">CREATE PRESCRIPTION</span>
            <h1>New Prescription</h1>
            <p>
              Issue a digital prescription for {patient?.name || "the selected patient"}.
            </p>
          </div>
        </header>

        {error && <div className="provider-error" role="alert"><p>{error}</p></div>}
        {notice && <div className="provider-status" role="status"><p>{notice}</p></div>}

        <form className="prescription-form" onSubmit={handleIssue}>
          <div className="form-section">
            <h3>Patient Information</h3>
            <div className="form-grid">
              <div className="form-field">
                <label>Patient Name</label>
                <p className="form-value">{patient?.name || "Patient"}</p>
              </div>
              <div className="form-field">
                <label>Patient ID</label>
                <p className="form-value">{patient?.patientId || patientIdFromRoute}</p>
              </div>
              <div className="form-field">
                <label>Doctor</label>
                <p className="form-value">{doctor?.name || "Doctor"}</p>
              </div>
              <div className="form-field">
                <label>Registration Number</label>
                <p className="form-value">
                  {doctor?.registrationNumber || "Not available"}
                </p>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Consultation Details</h3>
            <div className="form-grid">
              <div className="form-field wide">
                <label>Diagnosis <span className="required">*</span></label>
                <textarea
                  ref={fieldErrors.diagnosis ? firstInvalidRef : null}
                  className={fieldErrors.diagnosis ? "input-error" : ""}
                  value={diagnosis}
                  onChange={(e) => { setDiagnosis(e.target.value); setFieldErrors((current) => ({ ...current, diagnosis: undefined })); }}
                  rows={3}
                  placeholder="Enter diagnosis"
                />
                {fieldErrors.diagnosis && <p className="field-error">{fieldErrors.diagnosis}</p>}
              </div>
              <div className="form-field wide">
                <label>Symptoms / Clinical Notes</label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  rows={3}
                  placeholder="Enter clinical notes"
                />
              </div>
              <div className="form-field">
                <label>Appointment Reference (optional)</label>
                <select
                  value={appointmentId}
                  onChange={(e) => setAppointmentId(e.target.value)}
                >
                  <option value="">No appointment reference</option>
                  {appointments.map((appointment) => (
                    <option key={appointment._id} value={appointment._id}>
                      {formatApptDate(appointment.appointmentDate)} at {appointment.appointmentTime} ({appointment.status})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Medicines</h3>
            <p className="form-hint">
              Add one or more medicines. Each medicine requires name, dosage,
              frequency, and duration.
            </p>
            <div className="medicine-list">
              {fieldErrors.medicines && <p className="field-error">{fieldErrors.medicines}</p>}
              {medicines.map((m, i) => (
                <div key={i} className="medicine-item">
                  <div className="medicine-fields">
                    <input
                      ref={fieldErrors[`medicine-${i}-name`] ? firstInvalidRef : null}
                      className={fieldErrors[`medicine-${i}-name`] ? "input-error" : ""}
                      type="text"
                      value={m.name}
                      onChange={(e) => { updateMedicine(i, "name", e.target.value); setFieldErrors((current) => ({ ...current, [`medicine-${i}-name`]: undefined })); }}
                      placeholder="Medicine name"
                    />
                    <input
                      className={fieldErrors[`medicine-${i}-dosage`] ? "input-error" : ""}
                      type="text"
                      value={m.dosage}
                      onChange={(e) => { updateMedicine(i, "dosage", e.target.value); setFieldErrors((current) => ({ ...current, [`medicine-${i}-dosage`]: undefined })); }}
                      placeholder="Dosage"
                    />
                    <input
                      className={fieldErrors[`medicine-${i}-frequency`] ? "input-error" : ""}
                      type="text"
                      value={m.frequency}
                      onChange={(e) => { updateMedicine(i, "frequency", e.target.value); setFieldErrors((current) => ({ ...current, [`medicine-${i}-frequency`]: undefined })); }}
                      placeholder="Frequency"
                    />
                    <input
                      className={fieldErrors[`medicine-${i}-duration`] ? "input-error" : ""}
                      type="text"
                      value={m.duration}
                      onChange={(e) => { updateMedicine(i, "duration", e.target.value); setFieldErrors((current) => ({ ...current, [`medicine-${i}-duration`]: undefined })); }}
                      placeholder="Duration"
                    />
                    <input
                      type="text"
                      value={m.instructions}
                      onChange={(e) => updateMedicine(i, "instructions", e.target.value)}
                      placeholder="Instructions (e.g. after food)"
                    />
                  </div>
                  <button
                    type="button"
                    className="appointment-danger-button"
                    onClick={() => removeMedicine(i)}
                    disabled={medicines.length === 1}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="appointment-secondary-button"
                onClick={addMedicine}
              >
                + Add Medicine
              </button>
            </div>
          </div>

          <div className="form-section">
            <h3>Additional Details</h3>
            <div className="form-grid">
              <div className="form-field wide">
                <label>General Treatment Instructions</label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  placeholder="General treatment instructions"
                />
              </div>
              <div className="form-field">
                <label>Follow-up Date (optional)</label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>Issue Date</label>
                <p className="form-value">{issueDate} (set when issued)</p>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="appointment-secondary-button"
              onClick={handlePreview}
              disabled={saving}
            >
              Preview Prescription
            </button>
            <button
              type="submit"
              className="provider-primary-button"
              disabled={saving}
            >
              {saving ? "Issuing..." : "Issue Prescription"}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
