import { useEffect, useRef, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import { formatApptDate } from "../utils/appointmentDate";
import "./ProviderPages.css";

const API_BASE = "http://localhost:8001";

function authConfig() {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
}

export default function MyPrescriptions() {
  const [patientDoctors, setPatientDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [doctorPrescriptions, setDoctorPrescriptions] = useState([]);
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("doctors"); // "doctors" | "prescriptions"
  const loadingRef = useRef(false);

  async function loadPatientDoctors() {
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `${API_BASE}/prescription/patient-doctors`,
        authConfig()
      );
      setPatientDoctors(res.data.doctors ?? []);
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to load your prescriptions.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  async function loadDoctorPrescriptions() {
    if (!selectedDoctorId) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(
        `${API_BASE}/prescription/patient/doctor/${selectedDoctorId}`,
        authConfig()
      );
      const filtered = res.data.prescriptions ?? [];
      filtered.sort(
        (a, b) =>
          new Date(b.issueDate || b.createdAt).getTime() -
          new Date(a.issueDate || a.createdAt).getTime()
      );
      setDoctorPrescriptions(filtered);
      if (filtered.length > 0) {
        setDoctorInfo({
          _id: filtered[0].doctorId._id,
          name: filtered[0].doctorId.name,
          specialist: filtered[0].doctorId.specialist,
          clinicName: filtered[0].doctorId.clinicName,
          registrationNumber: filtered[0].doctorId.registrationNumber || "",
        });
      }
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to load prescriptions.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPatientDoctors();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (view === "prescriptions" && selectedDoctorId) {
      const timer = window.setTimeout(() => {
        void loadDoctorPrescriptions();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [view, selectedDoctorId]);

  function goBack() {
    setView("doctors");
    setSelectedDoctorId(null);
    setDoctorPrescriptions([]);
    setDoctorInfo(null);
  }

  return (
    <Layout>
      <div className="provider-page prescription-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">MY PRESCRIPTIONS</span>
            <h1>
              {view === "doctors" ? "Your Prescriptions" : "Prescriptions"}
            </h1>
            <p>
              {view === "doctors"
                ? "Doctors who have issued prescriptions to you."
                : `Prescriptions from ${doctorInfo?.name || "this doctor"}.`}
            </p>
          </div>
          {view === "prescriptions" && doctorInfo && (
            <button
              type="button"
              className="provider-primary-button"
              onClick={goBack}
            >
              ← Back to Doctors
            </button>
          )}
        </header>

        {error && (
          <div className="provider-error" role="alert">
            <p>{error}</p>
          </div>
        )}

        {!loading && view === "doctors" ? (
          <>
            {patientDoctors.length === 0 ? (
              <div className="appointment-empty">
                <h2>No prescriptions yet</h2>
                <p>
                  You haven't received any prescriptions from your doctors.
                  Once a doctor issues you a prescription, it will appear here.
                </p>
              </div>
            ) : (
              <>
                <section className="appointment-list-section">
                  <div className="appointment-list-heading">
                    <div>
                      <span className="provider-eyebrow">PRESCRIBING DOCTORS</span>
                      <h2 id="prescribing-doctors-title">Your Doctors</h2>
                    </div>
                  </div>
                  <div className="doctor-prescription-list">
                    {patientDoctors.map((d) => (
                      <div
                        key={d._id}
                        className="doctor-prescription-card"
                      >
                        <div className="doctor-prescription-info">
                          <div className="doctor-prescription-avatar">
                            {(d.name || "?").trim().charAt(0).toUpperCase()}
                          </div>
                          <div className="doctor-prescription-details">
                            <h3>{d.name}</h3>
                            {d.specialist && (
                              <p className="doctor-prescription-specialist">
                                {d.specialist}
                              </p>
                            )}
                            {d.clinicName && (
                              <p className="doctor-prescription-clinic">
                                🏥 {d.clinicName}
                              </p>
                            )}
                            <p className="doctor-prescription-count">
                              {d.prescriptionCount} prescription{
                                d.prescriptionCount !== 1 ? "s" : ""
                              } issued
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="provider-primary-button"
                          onClick={() => {
                            setSelectedDoctorId(d._id);
                            setDoctorInfo({
                              _id: d._id,
                              name: d.name,
                              specialist: d.specialist,
                              clinicName: d.clinicName,
                              registrationNumber: d.registrationNumber || "",
                            });
                            setView("prescriptions");
                          }}
                        >
                          Check Prescriptions
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </>
        ) : !loading && view === "prescriptions" ? (
          <>
            <button
              type="button"
              className="provider-primary-button"
              onClick={goBack}
              style={{ marginBottom: "20px" }}
            >
              ← Back to Doctors
            </button>
            {doctorPrescriptions.length === 0 ? (
              <div className="appointment-empty">
                <h2>No prescriptions from this doctor</h2>
                <p>
                  {doctorInfo?.name} hasn't issued any prescriptions to you yet.
                </p>
              </div>
            ) : (
              <>
                <section className="appointment-list-section">
                  <div className="appointment-list-heading">
                    <div>
                      <span className="provider-eyebrow">PRESCRIPTIONS</span>
                      <h2 id="prescriptions-title">
                        Prescriptions from {doctorInfo.name}
                      </h2>
                    </div>
                  </div>
                  <div className="prescription-list">
                    {doctorPrescriptions.map((p) => (
                      <div key={p._id} className="prescription-card">
                        <div className="prescription-card-header">
                          <span className="prescription-id">
                            Prescription ID: {p._id.toString().slice(-8)}
                          </span>
                          <span className="prescription-date">
                            {formatApptDate(
                              p.issueDate || p.createdAt
                            )}
                          </span>
                        </div>
                        {p.diagnosis && (
                          <p className="prescription-diagnosis">
                            <strong>Diagnosis:</strong> {p.diagnosis}
                          </p>
                        )}
                        {p.symptoms && (
                          <p className="prescription-symptoms">
                            <strong>Clinical Notes:</strong> {p.symptoms}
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
                              // View prescription - navigate to detail page with PDF option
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
          </>
        ) : loading ? (
          <p className="provider-status" role="status">
            Loading prescriptions...
          </p>
        ) : null}
      </div>
    </Layout>
  );
}
