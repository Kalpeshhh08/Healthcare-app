import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import AppointmentModal from "../components/AppointmentModal";
import AppointmentDetailDialog from "../components/AppointmentDetailDialog";
import { formatApptDate } from "../utils/appointmentDate";
import "./ProviderPages.css";

const API_BASE = "http://localhost:8001";

function authConfig() {
  const token = localStorage.getItem("token");
  return { headers: { Authorization: `Bearer ${token}` } };
}

function statusGroup(status) {
  if (["pending", "accepted"].includes(status)) return "upcoming";
  if (status === "completed") return "completed";
  if (status === "cancelled" || status === "rejected") return "cancelled";
  return "other";
}

function statusLabel(status) {
  const labels = {
    pending: "Pending",
    accepted: "Confirmed",
    alternate_requested: "Alternate Suggested",
    rejected: "Rejected",
    cancelled: "Cancelled",
    completed: "Completed",
  };
  return labels[status] ?? status?.replace(/_/g, " ") ?? status;
}

export default function AppointmentHistory() {
  const [appointments, setAppointments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [detailAppointment, setDetailAppointment] = useState(null);
  const [rebookDoctor, setRebookDoctor] = useState(null);
  const [actingAppointmentId, setActingAppointmentId] = useState(null);
  const appointmentsRequestInFlight = useRef(false);

  function loadAppointments(overridePage = page) {
    if (appointmentsRequestInFlight.current) return Promise.resolve();
    appointmentsRequestInFlight.current = true;
    const params = {};
    if (statusFilter && statusFilter !== "all") params.status = statusFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (doctorSearch.trim()) params.search = doctorSearch.trim();
    params.page = overridePage;
    params.limit = limit;

    return axios
      .get(`${API_BASE}/appointment/mine`, {
        params,
        ...authConfig(),
      })
      .then((response) => {
        setAppointments(response.data.appointments ?? []);
        setTotal(response.data.total ?? response.data.count ?? 0);
        setPage(response.data.page ?? overridePage);
        setLimit(response.data.limit ?? limit);
      })
      .catch((err) => {
        setError(err.response?.data?.error ?? "Failed to load appointments. Please try again.");
      })
      .finally(() => {
        appointmentsRequestInFlight.current = false;
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    setError("");
    loadAppointments();
  }, [statusFilter, startDate, endDate, doctorSearch, page, limit]);

  const totalPages = useMemo(() => Math.ceil(total / limit), [total, limit]);

  const upcoming = useMemo(
    () => appointments.filter((a) => statusGroup(a.status) === "upcoming"),
    [appointments]
  );
  const completed = useMemo(
    () => appointments.filter((a) => statusGroup(a.status) === "completed"),
    [appointments]
  );
  const cancelled = useMemo(
    () => appointments.filter((a) => statusGroup(a.status) === "cancelled"),
    [appointments]
  );

  const hasFilters =
    statusFilter !== "all" ||
    startDate !== "" ||
    endDate !== "" ||
    doctorSearch.trim() !== "";

  async function handleCancel(appointment) {
    setActingAppointmentId(String(appointment._id));
    try {
      await axios.patch(
        `${API_BASE}/appointment/${appointment._id}/cancel`,
        {},
        authConfig()
      );
      await loadAppointments();
      setDetailAppointment(null);
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to cancel appointment.");
    } finally {
      setActingAppointmentId(null);
    }
  }

  async function handleDetailCancel(updatedAppointment) {
    await loadAppointments();
    setDetailAppointment(updatedAppointment || null);
  }

  function openDetail(appointment) {
    setDetailAppointment(appointment);
    setError("");
  }

  function closeDetail() {
    setDetailAppointment(null);
    setError("");
  }

  function handleRebook(doctor) {
    setRebookDoctor(doctor);
    closeDetail();
  }

  return (
    <Layout>
      <div className="provider-page appointment-history-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">APPOINTMENT HISTORY</span>
            <h1>Your appointments</h1>
            <p>View and manage your upcoming and past appointments.</p>
          </div>
          <button
            type="button"
            className="provider-primary-button"
            onClick={() => loadAppointments()}
            disabled={loading || refreshing}
          >
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </header>

        {error && <p className="provider-error" role="alert">{error}</p>}

        {!loading && (
          <>
            <section className="appointment-history-filters">
              <form className="appointment-filter-form" onSubmit={(e) => e.preventDefault()}>
                <label>
                  Status
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="rejected">Rejected</option>
                    <option value="alternate_requested">Alternate Suggested</option>
                  </select>
                </label>
                <label>
                  From date
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <label>
                  To date
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <label>
                  Search by doctor
                  <input
                    type="search"
                    value={doctorSearch}
                    onChange={(e) => {
                      setDoctorSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Doctor name"
                  />
                </label>
                {hasFilters && (
                  <button
                    type="button"
                    className="appointment-secondary-button"
                    onClick={() => {
                      setStatusFilter("all");
                      setStartDate("");
                      setEndDate("");
                      setDoctorSearch("");
                      setPage(1);
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </form>
            </section>

            <section className="appointment-history-summary">
              <div className="history-summary-card">
                <span className="history-count">{upcoming.length}</span>
                <span className="history-count-label">Upcoming</span>
              </div>
              <div className="history-summary-card">
                <span className="history-count">{completed.length}</span>
                <span className="history-count-label">Completed</span>
              </div>
              <div className="history-summary-card">
                <span className="history-count">{cancelled.length}</span>
                <span className="history-count-label">Cancelled / Rejected</span>
              </div>
            </section>

            {appointments.length === 0 ? (
              <div className="appointment-empty">
                <h2>
                  {hasFilters ? "No appointments match your filters" : "No appointments yet"}
                </h2>
                <p>
                  {hasFilters
                    ? "Try adjusting your status, date, or doctor search."
                    : "Book your first appointment from Find Doctor &amp; Appointments."}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    className="provider-primary-button"
                    onClick={() => {
                      setStatusFilter("all");
                      setStartDate("");
                      setEndDate("");
                      setDoctorSearch("");
                      setPage(1);
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <h3 className="history-section-title">
                  Appointments ({appointments.length} of {total})
                </h3>
                <div className="appointment-history-list">
                  {appointments.map((appointment) => {
                    const busy = actingAppointmentId === String(appointment._id);
                    const group = statusGroup(appointment.status);
                    return (
                      <article
                        key={appointment._id}
                        className={`history-appointment-card history-card-${group}`}
                      >
                        <div className="history-card-main">
                          <div className="history-card-doctor">
                            <strong>{appointment.doctorName || "Doctor"}</strong>
                            {appointment.specialist && (
                              <span className="history-card-specialist">{appointment.specialist}</span>
                            )}
                            {appointment.clinicName && (
                              <span className="history-card-clinic">🏥 {appointment.clinicName}</span>
                            )}
                          </div>
                          <div className="history-card-schedule">
                            <span>{formatApptDate(appointment.appointmentDate)}</span>
                            <span>at {appointment.appointmentTime}</span>
                          </div>
                          <div className="history-card-id">
                            <span>Booking ID:</span>
                            <span className="mono">{appointment._id}</span>
                          </div>
                          <div className="history-card-reason">
                            <span>Reason:</span>
                            <span>{appointment.visitReason || "Not provided"}</span>
                          </div>
                        </div>
                        <div className="history-card-actions">
                          <span
                            className={`history-status-badge history-card-status-${appointment.status}`}
                          >
                            {statusLabel(appointment.status)}
                          </span>
                          <div className="history-card-buttons">
                            <button
                              type="button"
                              className="appointment-secondary-button history-btn-detail"
                              onClick={() => openDetail(appointment)}
                              disabled={busy}
                            >
                              Details
                            </button>
                            {group === "upcoming" && !busy ? (
                              <button
                                type="button"
                                className="appointment-danger-button history-btn-cancel"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      "Cancel this appointment? The booking history will be kept."
                                    )
                                  ) {
                                    handleCancel(appointment);
                                  }
                                }}
                              >
                                Cancel
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="history-pagination">
                    <button
                      type="button"
                      className="appointment-secondary-button"
                      onClick={() => setPage(page - 1)}
                      disabled={page <= 1 || loading}
                    >
                      ← Previous
                    </button>
                    <span className="history-page-info">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="appointment-secondary-button"
                      onClick={() => setPage(page + 1)}
                      disabled={page >= totalPages || loading}
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {detailAppointment && (
          <AppointmentDetailDialog
            appointment={detailAppointment}
            onClose={closeDetail}
            onRebook={handleRebook}
            onCancel={handleDetailCancel}
          />
        )}

        {rebookDoctor && (
          <AppointmentModal
            doctor={rebookDoctor}
            onClose={() => setRebookDoctor(null)}
            onBooked={() => {
              setRebookDoctor(null);
              loadAppointments();
            }}
          />
        )}
      </div>
    </Layout>
  );
}
