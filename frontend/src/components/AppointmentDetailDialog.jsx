import { useState } from "react";
import axios from "axios";
import { formatApptDate } from "../utils/appointmentDate";

const API_BASE = "http://localhost:8001";

function authConfig() {
  return { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
}

const STATUS_LABEL = {
  pending: "Pending",
  accepted: "Confirmed",
  alternate_requested: "Alternate Suggested",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
};

const STATUS_CLASSES = {
  pending: "history-status-badge history-status-pending",
  accepted: "history-status-badge history-status-accepted",
  alternate_requested: "history-status-badge history-status-alternate",
  rejected: "history-status-badge history-status-rejected",
  cancelled: "history-status-badge history-status-cancelled",
  completed: "history-status-badge history-status-completed",
};

function formatDateTimeISO(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

export default function AppointmentDetailDialog({
  appointment,
  onClose,
  onRebook,
  onCancel,
  acting = false,
}) {
  const [detailError, setDetailError] = useState("");

  if (!appointment) return null;

  const statusLabel =
    STATUS_LABEL[appointment.status] ??
    appointment.status?.replace(/_/g, " ") ??
    appointment.status;
  const statusClass =
    STATUS_CLASSES[appointment.status] || "history-status-badge";
  const canCancel =
    appointment.status === "pending" ||
    appointment.status === "accepted" ||
    appointment.status === "alternate_requested";

  async function handleCancel() {
    if (acting) return;
    if (!window.confirm("Cancel this appointment? The booking history will be kept.")) return;
    try {
      const response = await axios.patch(
        `${API_BASE}/appointment/${appointment._id}/cancel`,
        {},
        authConfig()
      );
      if (response.status === 200) {
        onClose();
        onCancel?.(response.data?.appointment ?? appointment);
      }
    } catch (err) {
      setDetailError(
        err.response?.data?.error ?? "Failed to cancel appointment. Please try again."
      );
    }
  }

  async function handleRebook() {
    if (!appointment.doctorId) return;
    onRebook?.({
      _id: appointment.doctorId,
      name: appointment.doctorName,
      specialist: appointment.specialist,
      clinicName: appointment.clinicName,
    });
    onClose();
  }

  return (
    <div
      className="appt-overlay"
      onClick={onClose}
      style={{ zIndex: 1400 }}
    >
      <div
        className="appt-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Appointment details"
      >
        <div className="appt-header">
          <h2>Appointment Details</h2>
          <button
            type="button"
            className="appt-close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="appt-doctor">
          <span className="dm-avatar" aria-hidden="true">
            {(appointment.doctorName || "?").trim().charAt(0).toUpperCase()}
          </span>
          <div className="appt-doctor-info">
            <strong>{appointment.doctorName || "Doctor"}</strong>
            {appointment.specialist && (
              <span className="appt-doctor-specialist">{appointment.specialist}</span>
            )}
            {appointment.clinicName && (
              <span className="appt-doctor-clinic">🏥 {appointment.clinicName}</span>
            )}
          </div>
        </div>

        {detailError && <div className="upload-error">{detailError}</div>}

        <div className="appt-detail-body">
          <div className="appt-detail-grid">
            <div className="appt-detail-field">
              <label>Booking ID</label>
              <span className="appt-detail-value mono">{appointment._id}</span>
            </div>
            <div className="appt-detail-field">
              <label>Date</label>
              <span className="appt-detail-value">
                {formatApptDate(appointment.appointmentDate)}
              </span>
            </div>
            <div className="appt-detail-field">
              <label>Time</label>
              <span className="appt-detail-value">{appointment.appointmentTime || "—"}</span>
            </div>
            <div className="appt-detail-field">
              <label>Status</label>
              <span className={`${statusClass} appt-detail-value`}>{statusLabel}</span>
            </div>
            <div className="appt-detail-field">
              <label>Reason for visit</label>
              <span className="appt-detail-value">
                {appointment.visitReason || "Not provided"}
              </span>
            </div>
            {appointment.alternateDate && (
              <div className="appt-detail-field">
                <label>Suggested date</label>
                <span className="appt-detail-value">
                  {formatApptDate(appointment.alternateDate)}
                </span>
              </div>
            )}
            {appointment.alternateTime && (
              <div className="appt-detail-field">
                <label>Suggested time</label>
                <span className="appt-detail-value">{appointment.alternateTime}</span>
              </div>
            )}
            <div className="appt-detail-field">
              <label>Requested at</label>
              <span className="appt-detail-value">
                {formatDateTimeISO(appointment.requestedAt)}
              </span>
            </div>
            <div className="appt-detail-field">
              <label>Last updated</label>
              <span className="appt-detail-value">
                {formatDateTimeISO(appointment.updatedAt)}
              </span>
            </div>
          </div>

          <section className="appt-history-section">
            <h3>History</h3>
            {appointment.history && appointment.history.length > 0 ? (
              <ul className="appt-history-list">
                {appointment.history.map((entry, index) => (
                  <li key={`${entry.event}-${entry.occurredAt || index}`} className="appt-history-item">
                    <strong>{entry.event.replace(/_/g, " ")}</strong>
                    {entry.fromDate && (
                      <span>
                        {" "}from {formatApptDate(entry.fromDate)} at {entry.fromTime || "—"}
                      </span>
                    )}
                    {entry.toDate && (
                      <span>
                        {" "}to {formatApptDate(entry.toDate)} at {entry.toTime || "—"}
                      </span>
                    )}
                    {entry.occurredAt && (
                      <span> · {formatDateTimeISO(entry.occurredAt)}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="appt-history-empty">No recorded appointment changes.</p>
            )}
          </section>
        </div>

        <div className="appt-detail-actions">
          <button
            type="button"
            className="doctor-back-btn appt-cancel-btn"
            onClick={onClose}
            disabled={acting}
          >
            Close
          </button>
          {appointment.doctorId && (
            <button
              type="button"
              className="send-btn appt-rebook-btn"
              onClick={handleRebook}
              disabled={acting}
            >
              {acting ? "Booking..." : "Book again with this doctor"}
            </button>
          )}
          {canCancel && appointment.doctorId ? (
            <button
              type="button"
              className="appointment-danger-button appt-cancel-detail-btn"
              onClick={handleCancel}
              disabled={acting}
            >
              Cancel appointment
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
