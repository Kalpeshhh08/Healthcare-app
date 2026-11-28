import { useEffect, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import { formatApptDate } from "../utils/appointmentDate";
import "./ProviderPages.css";

const API_BASE = "http://localhost:8001";

function authConfig() {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
}

export default function DoctorPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPrescriptions() {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${API_BASE}/prescription/doctor`, authConfig());
      const data = res.data.prescriptions ?? [];
      data.sort(
        (a, b) =>
          new Date(b.issueDate || b.createdAt).getTime() -
          new Date(a.issueDate || a.createdAt).getTime()
      );
      setPrescriptions(data);
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to load your prescriptions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPrescriptions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="provider-page">
          <p className="provider-status" role="status">Loading prescriptions...</p>
        </div>
      </Layout>
    );
  }

  if (error) {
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

  return (
    <Layout>
      <div className="provider-page prescription-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">MY PRESCRIPTIONS</span>
            <h1>Prescriptions Issued</h1>
            <p>Prescriptions you have issued to your patients.</p>
          </div>
        </header>

        {prescriptions.length === 0 ? (
          <div className="appointment-empty">
            <h2>No prescriptions yet</h2>
            <p>
              You haven't issued any prescriptions yet. Go to My Patients and
              create a prescription for a connected patient.
            </p>
          </div>
        ) : (
          <>
            <section className="appointment-list-section">
              <div className="appointment-list-heading">
                <div>
                  <span className="provider-eyebrow">ISSUED PRESCRIPTIONS</span>
                  <h2 id="issued-prescriptions-title">
                    Prescriptions ({prescriptions.length})
                  </h2>
                </div>
              </div>
              <div className="prescription-list">
                {prescriptions.map((p) => (
                  <div key={p._id} className="prescription-card">
                    <div className="prescription-card-header">
                      <span className="prescription-id">
                        Prescription ID: {p._id.toString().slice(-8)}
                      </span>
                      <span className="prescription-date">
                        {formatApptDate(p.issueDate || p.createdAt)}
                      </span>
                    </div>
                    <div className="prescription-patient">
                      <strong>Patient:</strong> {p.patientId?.name || "Patient"}
                      {p.patientId?.age && ` (Age ${p.patientId.age})`}
                    </div>
                    {p.diagnosis && (
                      <p className="prescription-diagnosis">
                        <strong>Diagnosis:</strong> {p.diagnosis}
                      </p>
                    )}
                    {p.appointmentId && (
                      <p className="prescription-appointment">
                        <strong>Appointment:</strong>
                        {formatApptDate(
                          p.appointmentId.appointmentDate
                        )} at {p.appointmentId.appointmentTime}
                      </p>
                    )}
                    <div className="prescription-actions">
                      <button
                        type="button"
                        className="provider-primary-button"
                        onClick={() => {
                          window.location.href = `/prescription/${p._id}`;
                        }}
                      >
                        View Prescription
                      </button>
                      <button
                        type="button"
                        className="appointment-secondary-button"
                        onClick={() => window.open(`/prescription/${p._id}?download=1`, "_blank", "noopener,noreferrer")}
                      >
                        Download PDF
                      </button>
                    </div>
                    {p.medicines && p.medicines.length > 0 && (
                      <div className="prescription-medicines">
                        <strong>Medicines:</strong>
                        <ul className="prescription-medicine-list">
                          {p.medicines.map((m, i) => (
                            <li key={i}>
                              {m.name} - {m.dosage}, {m.frequency}, for
                              {m.duration}{m.instructions ? ` (${m.instructions})` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
