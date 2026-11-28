import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import Layout from "../components/Layout";
import { formatApptDate } from "../utils/appointmentDate";
import "./ProviderPages.css";

const API_BASE = "http://localhost:8001";

function authConfig() {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character]);
}

export default function PrescriptionDetail() {
  const { id: prescriptionId } = useParams();
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPrescription();
  }, [prescriptionId]);

  useEffect(() => {
    if (prescription && new URLSearchParams(window.location.search).get("download") === "1") {
      downloadPDF();
    }
  }, [prescription]);

  async function loadPrescription() {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE}/prescription/${prescriptionId}`, authConfig());
      setPrescription(res.data.prescription);
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to load prescription.");
    } finally {
      setLoading(false);
    }
  }

  function downloadPDF() {
    if (!prescription) return;
    const printWindow = window.open("", "_blank");
    const issueDate = new Date(prescription.issueDate || prescription.createdAt).toLocaleDateString();
    const medicinesHtml = (prescription.medicines || []).map(
      (m, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${escapeHtml(m.name)}</td>
          <td>${escapeHtml(m.dosage)}</td>
          <td>${escapeHtml(m.frequency)}</td>
          <td>${escapeHtml(m.duration)}</td>
          <td>${escapeHtml(m.instructions || "—")}</td>
        </tr>
      `
    ).join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${prescription._id}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #18332e; line-height: 1.6; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #176b5b; padding-bottom: 20px; margin-bottom: 30px; }
          .header h1 { color: #176b5b; margin: 0; }
          .prescription-id { font-size: 14px; color: #526762; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
          .info-box { border: 1px solid #dce7e2; border-radius: 8px; padding: 15px; background: #fbfdfc; }
          .info-box h3 { margin-top: 0; color: #176b5b; font-size: 16px; border-bottom: 1px solid #dce7e2; padding-bottom: 8px; }
          .info-box p { margin: 5px 0; font-size: 14px; }
          .diagnosis-section { margin-bottom: 30px; }
          .diagnosis-section h3 { color: #176b5b; font-size: 16px; border-bottom: 1px solid #dce7e2; padding-bottom: 8px; }
          .medicines-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          .medicines-table th { background: #176b5b; color: white; padding: 10px; text-align: left; font-size: 14px; }
          .medicines-table td { padding: 10px; border: 1px solid #dce7e2; font-size: 14px; }
          .instructions-section { margin-bottom: 30px; }
          .instructions-section h3 { color: #176b5b; font-size: 16px; border-bottom: 1px solid #dce7e2; padding-bottom: 8px; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #526762; border-top: 1px solid #dce7e2; padding-top: 20px; }
          @media print { body { padding: 0; } .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Healthcare App - Digital Prescription</h1>
          <div class="prescription-id">Prescription ID: ${prescription._id}</div>
        </div>

        <div class="info-grid">
          <div class="info-box">
            <h3>Doctor Information</h3>
          <p><strong>Name:</strong> ${escapeHtml(prescription.doctorId?.name || "Doctor")}</p>
          <p><strong>Specialty:</strong> ${escapeHtml(prescription.doctorId?.specialist || "—")}</p>
          <p><strong>Clinic:</strong> ${escapeHtml(prescription.doctorId?.clinicName || "—")}</p>
          <p><strong>Registration:</strong> ${escapeHtml(prescription.doctorId?.registrationNumber || "Not available")}</p>
          </div>
          <div class="info-box">
            <h3>Patient Information</h3>
          <p><strong>Name:</strong> ${escapeHtml(prescription.patientId?.name || "Patient")}</p>
          <p><strong>Patient ID:</strong> ${escapeHtml(prescription.patientId?._id || "—")}</p>
            <p><strong>Issue Date:</strong> ${issueDate}</p>
            ${prescription.appointmentId ? `<p><strong>Appointment:</strong> ${formatApptDate(prescription.appointmentId.appointmentDate)} at ${prescription.appointmentId.appointmentTime}</p>` : ""}
          </div>
        </div>

        <div class="diagnosis-section">
          <h3>Diagnosis</h3>
          <p>${escapeHtml(prescription.diagnosis)}</p>
        </div>

        ${prescription.symptoms ? `
        <div class="diagnosis-section">
          <h3>Clinical Notes</h3>
          <p>${escapeHtml(prescription.symptoms)}</p>
        </div>
        ` : ""}

        <div class="diagnosis-section">
          <h3>Medicines</h3>
          <table class="medicines-table">
            <thead>
              <tr>
                <th>#</th><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th>
              </tr>
            </thead>
            <tbody>
              ${medicinesHtml}
            </tbody>
          </table>
        </div>

        ${prescription.instructions ? `
        <div class="instructions-section">
          <h3>Treatment Instructions</h3>
          <p>${escapeHtml(prescription.instructions)}</p>
        </div>
        ` : ""}

        ${prescription.followUpDate ? `
        <div class="instructions-section">
          <h3>Follow-up Date</h3>
          <p>${prescription.followUpDate}</p>
        </div>
        ` : ""}

        <div class="footer">
          <p>This prescription was issued by a licensed healthcare professional through the Healthcare App.</p>
          <p>Prescription generated on ${new Date().toLocaleDateString()}</p>
        </div>
      </body>
      </html>
    `;

    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="provider-page">
          <p className="provider-status" role="status">Loading prescription...</p>
        </div>
      </Layout>
    );
  }

  if (error || !prescription) {
    return (
      <Layout>
        <div className="provider-page">
          <div className="provider-error" role="alert">
            <p>{error || "Prescription not found."}</p>
          </div>
        </div>
      </Layout>
    );
  }

  const issueDate = new Date(prescription.issueDate || prescription.createdAt).toLocaleDateString();

  return (
    <Layout>
      <div className="provider-page prescription-detail-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">PRESCRIPTION DETAILS</span>
            <h1>Prescription</h1>
            <p>Issued on {issueDate}</p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              className="provider-primary-button"
              onClick={downloadPDF}
            >
              📄 Download PDF
            </button>
            <button
              type="button"
              className="appointment-secondary-button"
              onClick={() => window.history.back()}
            >
              ← Back
            </button>
          </div>
        </header>

        <div className="prescription-detail-card">
          <div className="detail-grid">
            <div className="detail-box">
              <h3>Doctor</h3>
              <p><strong>Name:</strong> {prescription.doctorId?.name || "Doctor"}</p>
              <p><strong>Specialty:</strong> {prescription.doctorId?.specialist || "—"}</p>
              <p><strong>Clinic:</strong> {prescription.doctorId?.clinicName || "—"}</p>
              <p><strong>Registration:</strong> {prescription.doctorId?.registrationNumber || "Not available"}</p>
            </div>
            <div className="detail-box">
              <h3>Patient</h3>
              <p><strong>Name:</strong> {prescription.patientId?.name || "Patient"}</p>
              <p><strong>Patient ID:</strong> {prescription.patientId?._id || "—"}</p>
              <p><strong>Issue Date:</strong> {issueDate}</p>
              {prescription.appointmentId && (
                <p><strong>Appointment:</strong> {formatApptDate(prescription.appointmentId.appointmentDate)} at {prescription.appointmentId.appointmentTime}</p>
              )}
            </div>
          </div>

          <div className="detail-section">
            <h3>Diagnosis</h3>
            <p>{prescription.diagnosis}</p>
          </div>

          {prescription.symptoms && (
            <div className="detail-section">
              <h3>Clinical Notes</h3>
              <p>{prescription.symptoms}</p>
            </div>
          )}

          <div className="detail-section">
            <h3>Medicines ({prescription.medicines?.length || 0})</h3>
            <div className="medicines-list">
              {(prescription.medicines || []).map((m, i) => (
                <div key={i} className="medicine-item">
                  <span className="medicine-number">{i + 1}.</span>
                  <span className="medicine-name">{m.name}</span>
                  <span className="medicine-details">
                    {m.dosage} • {m.frequency} • {m.duration}
                    {m.instructions ? ` — ${m.instructions}` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {prescription.instructions && (
            <div className="detail-section">
              <h3>Treatment Instructions</h3>
              <p>{prescription.instructions}</p>
            </div>
          )}

          {prescription.followUpDate && (
            <div className="detail-section">
              <h3>Follow-up Date</h3>
              <p>{prescription.followUpDate}</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
