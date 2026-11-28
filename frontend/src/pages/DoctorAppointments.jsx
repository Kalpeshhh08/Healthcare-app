import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import Layout from "../components/Layout";
import { AvailabilitySettings } from "../components/AppointmentDashboard";
import AlternateTimeModal from "../components/AlternateTimeModal";
import { formatApptDate } from "../utils/appointmentDate";
import "./Home.css";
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

function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [isAvailable, setIsAvailable] = useState(false);
  const [availabilityDraft, setAvailabilityDraft] = useState(false);
  const [availabilityEditorOpen, setAvailabilityEditorOpen] = useState(false);
  const [availabilityNotice, setAvailabilityNotice] = useState("");
  const [availabilityRefreshKey, setAvailabilityRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [actingAppointmentId, setActingAppointmentId] = useState("");
  const [alternateAppointmentId, setAlternateAppointmentId] = useState("");
  const [error, setError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);
  // History filters
  const [doctorStatusFilter, setDoctorStatusFilter] = useState("all");
  const [doctorStartDate, setDoctorStartDate] = useState("");
  const [doctorEndDate, setDoctorEndDate] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const loadingRef = useRef(false);
  const refreshPageRef = useRef(null);

  const fetchDoctorWorkspace = useCallback(() => {
    return Promise.all([
      axios.get(`${API_BASE}/user/me`, authConfig()),
      axios.get(`${API_BASE}/appointment/doctor`, {
        params: {
          status: doctorStatusFilter !== "all" ? doctorStatusFilter : undefined,
          startDate: doctorStartDate || undefined,
          endDate: doctorEndDate || undefined,
          search: patientSearch.trim() || undefined,
          page,
          limit,
        },
        ...authConfig(),
      }),
    ]);
  }, [doctorStatusFilter, doctorStartDate, doctorEndDate, patientSearch, page, limit]);

  async function loadAppointments() {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      const [profile, response] = await fetchDoctorWorkspace();
      if (profile.data?.effectiveRole !== "doctor") {
        setAccessDenied(true);
        setError("Appointment management is available only to approved, active doctors.");
        setAppointments([]);
        setTotal(0);
        return;
      }
      setIsAvailable(profile.data?.doctorAvailability === true);
      setAvailabilityDraft(profile.data?.doctorAvailability === true);
      setAppointments(response.data?.appointments ?? []);
      setTotal(response.data.total ?? response.data.count ?? 0);
      setPage(response.data.page ?? page);
      setLimit(response.data.limit ?? limit);
      setAvailabilityRefreshKey((current) => current + 1);
      setAccessDenied(false);
    } catch (err) {
      setAccessDenied(err.response?.status === 403);
      if (err.response?.status === 403) setAppointments([]);
      setError(
        err.response?.data?.error ??
          "Could not load appointments. Please try again."
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshPageRef.current = loadAppointments;
  });

  useEffect(() => {
    let active = true;
    loadingRef.current = true;
    fetchDoctorWorkspace()
      .then(([profile, response]) => {
        if (!active) return;
        if (profile.data?.effectiveRole !== "doctor") {
          setAccessDenied(true);
          setError("Appointment management is available only to approved, active doctors.");
          setAppointments([]);
          setTotal(0);
          return;
        }
        setIsAvailable(profile.data?.doctorAvailability === true);
        setAvailabilityDraft(profile.data?.doctorAvailability === true);
        setAppointments(response.data?.appointments ?? []);
        setTotal(response.data.total ?? response.data.count ?? 0);
        setPage(response.data.page ?? page);
        setLimit(response.data.limit ?? limit);
        setAvailabilityRefreshKey((current) => current + 1);
        setAccessDenied(false);
      })
      .catch((err) => {
        if (!active) return;
        setAccessDenied(err.response?.status === 403);
        setError(err.response?.data?.error ?? "Could not load your doctor appointments.");
      })
      .finally(() => {
        loadingRef.current = false;
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDoctorWorkspace, doctorStatusFilter, doctorStartDate, doctorEndDate, patientSearch, page, limit]);

  useEffect(() => {
    const refreshVisiblePage = () => {
      if (document.visibilityState === "visible") refreshPageRef.current?.();
    };
    window.addEventListener("focus", refreshVisiblePage);
    document.addEventListener("visibilitychange", refreshVisiblePage);
    return () => {
      window.removeEventListener("focus", refreshVisiblePage);
      document.removeEventListener("visibilitychange", refreshVisiblePage);
    };
  }, []);

  async function saveAvailability(event) {
    event.preventDefault();
    setUpdatingAvailability(true);
    setError("");
    setAvailabilityNotice("");
    try {
      const response = await axios.patch(
        `${API_BASE}/doctor/availability`,
        { isAvailable: availabilityDraft },
        authConfig()
      );
      const savedAvailability = response.data?.isAvailable === true;
      setIsAvailable(savedAvailability);
      setAvailabilityDraft(savedAvailability);
      setAvailabilityNotice(
        savedAvailability
          ? "Availability saved. Patients can now find and book you."
          : "Availability saved. You will no longer appear as bookable to patients."
      );
      setAvailabilityEditorOpen(false);
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to update availability.");
    } finally {
      setUpdatingAvailability(false);
    }
  }

  async function respondToAppointment(id, action) {
    setActingAppointmentId(String(id));
    setError("");
    try {
      await axios.patch(
        `${API_BASE}/appointment/${id}/respond`,
        { action },
        authConfig()
      );
      await loadAppointments();
    } catch (err) {
      setError(err.response?.data?.error ?? "Failed to update appointment.");
    } finally {
      setActingAppointmentId("");
    }
  }

  const today = todayLocalISO();
  const ACTIVE_STATUSES = ["pending", "accepted", "alternate_requested"];
  const CANCELLED_REJECTED_STATUSES = ["cancelled", "rejected"];

  const filtered = useMemo(
    () =>
      appointments.filter((appointment) => {
        if (doctorStatusFilter !== "all" && appointment.status !== doctorStatusFilter) {
          return false;
        }
        if (doctorStartDate && appointment.appointmentDate < doctorStartDate) {
          return false;
        }
        if (doctorEndDate && appointment.appointmentDate > doctorEndDate) {
          return false;
        }
        return true;
      }),
    [appointments, doctorStatusFilter, doctorStartDate, doctorEndDate]
  );

  // Upcoming: scheduled on or after today, with active workflow statuses.
  const isUpcoming = (appointment) =>
    appointment.appointmentDate >= today &&
    ACTIVE_STATUSES.includes(appointment.status);
  const isCancelledRejected = (appointment) =>
    CANCELLED_REJECTED_STATUSES.includes(appointment.status);

  const upcoming = filtered.filter(isUpcoming);
  // Past: everything that is not upcoming and not cancelled/rejected.
  // This includes completed appointments (scheduled today or in the past)
  // and past-dated appointments with active workflow statuses.
  const past = filtered.filter(
    (appointment) => !isUpcoming(appointment) && !isCancelledRejected(appointment)
  );
  // Cancelled / Rejected: always visible in history regardless of scheduled date.
  const cancelledRejected = filtered.filter(isCancelledRejected);

  const hasFilters =
    doctorStatusFilter !== "all" ||
    doctorStartDate !== "" ||
    doctorEndDate !== "" ||
    patientSearch.trim() !== "";

  const totalPages = Math.ceil(total / limit);

  function renderAppointments(items, emptyText) {
    if (items.length === 0) return <p className="appointment-empty">{emptyText}</p>;
    return (
      <div className="appointment-records">
        {items.map((appointment) => {
          const busy = actingAppointmentId === String(appointment._id);
          return (
            <article className="appointment-record" key={appointment._id}>
              <div className="appointment-record-main">
                <h3>{appointment.patientName || "Patient"}</h3>
                <p>
                  {appointment.patientAge
                    ? `Age ${appointment.patientAge}`
                    : "Patient details are limited to authorized information."}
                </p>
                <p>
                  {formatApptDate(appointment.appointmentDate)} at {appointment.appointmentTime}
                </p>
                {appointment.status === "alternate_requested" && appointment.alternateDate && (
                  <p className="appointment-alternate">
                    Suggested: {formatApptDate(appointment.alternateDate)} at {appointment.alternateTime}
                  </p>
                )}
              </div>
              <span className={`appointment-status appointment-status-${appointment.status}`}>
                {appointment.status.replaceAll("_", " ")}
              </span>
              {appointment.status === "pending" && (
                <div className="appointment-record-actions">
                  <button
                    type="button"
                    className="provider-primary-button"
                    disabled={busy}
                    onClick={() => respondToAppointment(appointment._id, "accept")}
                  >
                    {busy ? "Updating..." : "Accept"}
                  </button>
                  <button
                    type="button"
                    className="appointment-secondary-button"
                    disabled={busy}
                    onClick={() => setAlternateAppointmentId(appointment._id)}
                  >
                    Suggest another time
                  </button>
                  <button
                    type="button"
                    className="appointment-danger-button"
                    disabled={busy}
                    onClick={() => respondToAppointment(appointment._id, "reject")}
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <Layout>
      <div className="provider-page appointment-page">
        <header className="provider-page-heading">
          <div>
            <span className="provider-eyebrow">DOCTOR WORKSPACE</span>
            <h1>Set Appointment</h1>
            <p>Manage your appointment availability and review patient requests.</p>
          </div>
          <button
            type="button"
            className="appointment-secondary-button"
            onClick={loadAppointments}
            disabled={loading || accessDenied}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {error && (
          <div className={accessDenied ? "appointment-access-notice" : "provider-error"} role="alert">
            <p>{error}</p>
            {accessDenied && (
              <p>Pending or rejected doctor applications continue to use patient services while awaiting approval.</p>
            )}
          </div>
        )}

        {!accessDenied && (loading ? (
          <p className="provider-status" role="status">Loading appointment requests...</p>
        ) : (
          <>
            <section className="doctor-availability-panel" aria-labelledby="doctor-availability-title">
              <div>
                <span className="provider-eyebrow">BOOKING STATUS</span>
                <h2 id="doctor-availability-title">
                  {isAvailable ? "Accepting appointment requests" : "Not accepting new appointment requests"}
                </h2>
                <p>
                  Saved setting: {isAvailable ? "Available for booking" : "Not available for booking"}. Configure your weekly hours, breaks, and unavailable dates below.
                </p>
              </div>
              <button
                type="button"
                className="provider-primary-button doctor-availability-button"
                onClick={() => {
                  setAvailabilityDraft(isAvailable);
                  setAvailabilityNotice("");
                  setError("");
                  setAvailabilityEditorOpen((open) => !open);
                }}
                disabled={updatingAvailability === true}
                aria-expanded={availabilityEditorOpen}
                aria-controls="doctor-availability-editor"
              >
                {availabilityEditorOpen ? "Close Manage Appointment" : "Manage Appointment"}
              </button>
            </section>
            {availabilityNotice && (
              <p className="doctor-availability-notice" role="status">{availabilityNotice}</p>
            )}
            {availabilityEditorOpen && (
              <div id="doctor-availability-editor" className="doctor-availability-editor">
                <form onSubmit={saveAvailability}>
                  <label className="doctor-availability-toggle">
                    <input
                      type="checkbox"
                      checked={availabilityDraft}
                      onChange={(event) => setAvailabilityDraft(event.target.checked)}
                      disabled={updatingAvailability === true}
                    />
                    <span>Accept patient bookings</span>
                  </label>
                  <div className="doctor-availability-actions">
                    <button
                      type="submit"
                      className="provider-primary-button"
                      disabled={updatingAvailability === true || availabilityDraft === isAvailable}
                    >
                      {updatingAvailability === true ? "Saving..." : "Save booking status"}
                    </button>
                    <button
                      type="button"
                      className="appointment-secondary-button"
                      disabled={updatingAvailability === true}
                      onClick={() => {
                        setAvailabilityDraft(isAvailable);
                        setAvailabilityEditorOpen(false);
                      }}
                    >
                      Close
                    </button>
                  </div>
                </form>
                <AvailabilitySettings
                  onUpdated={loadAppointments}
                  refreshKey={availabilityRefreshKey}
                />
                <p className="doctor-availability-help">
                  Changes to your working hours and exceptions update future bookable slots. Existing appointments are preserved.
                </p>
              </div>
            )}

            <section className="appointment-history-filters">
              <form className="appointment-filter-form" onSubmit={(e) => e.preventDefault()}>
                <label>
                  Status
                  <select
                    value={doctorStatusFilter}
                    onChange={(e) => {
                      setDoctorStatusFilter(e.target.value);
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
                    value={doctorStartDate}
                    onChange={(e) => {
                      setDoctorStartDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <label>
                  To date
                  <input
                    type="date"
                    value={doctorEndDate}
                    onChange={(e) => {
                      setDoctorEndDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                <label>
                  Search by patient
                  <input
                    type="search"
                    value={patientSearch}
                    onChange={(e) => {
                      setPatientSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Patient name"
                  />
                </label>
                {hasFilters && (
                  <button
                    type="button"
                    className="appointment-secondary-button"
                    onClick={() => {
                      setDoctorStatusFilter("all");
                      setDoctorStartDate("");
                      setDoctorEndDate("");
                      setPatientSearch("");
                      setPage(1);
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </form>
            </section>

            <section className="appointment-list-section" aria-labelledby="upcoming-appointments-title">
              <div className="appointment-list-heading">
                <div>
                  <span className="provider-eyebrow">SCHEDULE</span>
                  <h2 id="upcoming-appointments-title">Upcoming appointments</h2>
                </div>
              </div>
              {renderAppointments(upcoming, "No upcoming appointments.")}
            </section>

            <section className="appointment-history-section" aria-labelledby="appointment-history-title">
              <div className="appointment-list-heading">
                <div>
                  <span className="provider-eyebrow">APPOINTMENT HISTORY</span>
                  <h2 id="appointment-history-title">Appointment History</h2>
                </div>
              </div>
              <section className="appointment-list-section" aria-labelledby="past-appointments-title">
                <div className="appointment-list-heading">
                  <div>
                    <span className="provider-eyebrow">PAST APPOINTMENTS</span>
                    <h3 id="past-appointments-title">Past Appointments</h3>
                  </div>
                </div>
                {renderAppointments(past, "No past appointments.")}
              </section>
              <section className="appointment-list-section" aria-labelledby="cancelled-rejected-appointments-title">
                <div className="appointment-list-heading">
                  <div>
                    <span className="provider-eyebrow">CANCELLED / REJECTED</span>
                    <h3 id="cancelled-rejected-appointments-title">Cancelled / Rejected</h3>
                  </div>
                </div>
                {renderAppointments(cancelledRejected, "No cancelled or rejected appointments.")}
              </section>
            </section>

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
                <span className="history-page-info">Page {page} of {totalPages}</span>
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
        ))}
      </div>
      {alternateAppointmentId && (
        <AlternateTimeModal
          appointmentId={alternateAppointmentId}
          onClose={() => setAlternateAppointmentId("")}
          onSuggested={() => {
            setAlternateAppointmentId("");
            loadAppointments();
          }}
        />
      )}
    </Layout>
  );
}

export default DoctorAppointments;
