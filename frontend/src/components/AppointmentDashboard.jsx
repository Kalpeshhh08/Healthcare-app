import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:8001";
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function todayLocalISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function authConfig() {
  return { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
}

function displayDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function AppointmentItem({ appointment, doctorView, onCancel, onComplete, onReschedule }) {
  const statusLabel = appointment.status === "accepted"
    ? "Confirmed"
    : appointment.status?.replace(/_/g, " ");
  const isUpcoming = ["pending", "accepted"].includes(appointment.status) &&
    appointment.appointmentDate >= todayLocalISO();

  return (
    <article className="smart-appointment-card">
      <div className="smart-appointment-heading">
        <div>
          <strong>{doctorView ? appointment.patientName : appointment.doctorName}</strong>
          <span>{displayDate(appointment.appointmentDate)} at {appointment.appointmentTime}</span>
        </div>
        <span className={`smart-appointment-status smart-status-${appointment.status}`}>
          {statusLabel}
        </span>
      </div>
      {appointment.specialist ? <p>{appointment.specialist}</p> : null}
      <p className="smart-appointment-reason">
        <strong>Reason for visit:</strong> {appointment.visitReason || "Not provided"}
      </p>
      <p className="smart-appointment-id">Appointment ID: {appointment._id}</p>
      {isUpcoming ? (
        <div className="smart-appointment-actions">
          <button type="button" onClick={() => onReschedule(appointment)}>
            Reschedule
          </button>
          <button type="button" onClick={() => onCancel(appointment)}>
            Cancel
          </button>
          {doctorView && appointment.status === "accepted" ? (
            <button type="button" onClick={() => onComplete(appointment)}>
              Mark completed
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function AvailabilitySettings({ onUpdated = () => {}, refreshKey = 0 }) {
  const [availability, setAvailability] = useState(null);
  const [blockedDate, setBlockedDate] = useState("");
  const [period, setPeriod] = useState({ date: "", startTime: "", endTime: "" });
  const [breakInput, setBreakInput] = useState({ dayOfWeek: "1", startTime: "", endTime: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Copy working hours to other days
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copySourceDay, setCopySourceDay] = useState(null);
  const [copyDest, setCopyDest] = useState(new Set());
  const [copyError, setCopyError] = useState("");
  const [copyOverwriteConfirmed, setCopyOverwriteConfirmed] = useState(false);
  // Copy breaks to other days
  const [breakCopyModalOpen, setBreakCopyModalOpen] = useState(false);
  const [breakCopySourceDay, setBreakCopySourceDay] = useState(null);
  const [breakCopyDest, setBreakCopyDest] = useState(new Set());
  const [breakCopyError, setBreakCopyError] = useState("");
  const [breakCopyOverwriteConfirmed, setBreakCopyOverwriteConfirmed] = useState(false);

  useEffect(() => {
    let active = true;
    axios.get(`${API_BASE}/doctor/availability`, authConfig())
      .then(({ data }) => {
        if (active) {
          setAvailability(data.availability);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error ?? "Availability settings could not be loaded.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [refreshKey]);

  function updateHours(dayOfWeek, field, value) {
    setAvailability((current) => {
      const currentHours = current.workingHours.filter((range) => range.dayOfWeek !== dayOfWeek);
      const existing = current.workingHours.find((range) => range.dayOfWeek === dayOfWeek);
      if (!existing && field === "enabled") {
        currentHours.push({ dayOfWeek, startTime: "09:00", endTime: "17:00" });
      } else if (existing && field !== "enabled") {
        currentHours.push({ ...existing, [field]: value });
      }
      return { ...current, workingHours: currentHours };
    });
  }

  async function saveAvailability(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await axios.put(
        `${API_BASE}/doctor/availability`,
        availability,
        authConfig()
      );
      setAvailability(data.availability);
      setNotice("Availability saved. Patients will see only current bookable slots.");
      onUpdated();
    } catch (err) {
      setError(err.response?.data?.error ?? "Availability could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  function addBlockedDate() {
    if (!blockedDate) return;
    setAvailability((current) => ({
      ...current,
      blockedDates: [...new Set([...current.blockedDates, blockedDate])].sort(),
    }));
    setBlockedDate("");
  }

  function addUnavailablePeriod() {
    if (!period.date || !period.startTime || !period.endTime) return;
    setAvailability((current) => ({
      ...current,
      unavailablePeriods: [...current.unavailablePeriods, period],
    }));
    setPeriod({ date: "", startTime: "", endTime: "" });
  }

  function addBreak() {
    if (!breakInput.startTime || !breakInput.endTime) return;
    setAvailability((current) => ({
      ...current,
      breaks: [
        ...current.breaks,
        { ...breakInput, dayOfWeek: Number(breakInput.dayOfWeek) },
      ],
    }));
    setBreakInput({ ...breakInput, startTime: "", endTime: "" });
  }

  function getDayRange(dayOfWeek) {
    return availability?.workingHours.find((item) => item.dayOfWeek === dayOfWeek) ?? null;
  }
  function hasHours(dayOfWeek) {
    return Boolean(getDayRange(dayOfWeek));
  }
  function timeToMinutes(value) {
    if (typeof value !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      return null;
    }
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function openCopyModal() {
    setCopyError("");
    const sourceOptions = WEEKDAYS.map((_, index) => index).filter(hasHours);
    if (sourceOptions.length === 0) {
      setCopyError("Configure working hours for at least one day before copying.");
      return;
    }
    setCopySourceDay(sourceOptions[0]);
    setCopyDest(new Set());
    setCopyOverwriteConfirmed(false);
    setCopyModalOpen(true);
  }

  function toggleDest(dayOfWeek) {
    setCopyDest((current) => {
      const next = new Set(current);
      if (next.has(dayOfWeek)) next.delete(dayOfWeek);
      else next.add(dayOfWeek);
      return next;
    });
    setCopyOverwriteConfirmed(false);
  }

  function selectAllDest() {
    setCopyDest(new Set(WEEKDAYS.map((_, index) => index).filter((index) => index !== copySourceDay)));
    setCopyOverwriteConfirmed(false);
  }
  function selectNoneDest() {
    setCopyDest(new Set());
    setCopyOverwriteConfirmed(false);
  }

  function applyCopy(destinations) {
    const sourceRange = getDayRange(copySourceDay);
    if (!sourceRange) return;
    const nextHours = availability.workingHours.filter(
      (item) => !destinations.includes(item.dayOfWeek),
    );
    for (const dayOfWeek of destinations) {
      nextHours.push({ dayOfWeek, startTime: sourceRange.startTime, endTime: sourceRange.endTime });
    }
    nextHours.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    setAvailability((current) => ({ ...current, workingHours: nextHours }));
    setNotice(
      `Working hours copied to ${destinations.length} day(s). Click Save availability to persist.`,
    );
    setCopyModalOpen(false);
    setCopyDest(new Set());
    setCopyOverwriteConfirmed(false);
  }

  function handleApplyCopy() {
    if (copySourceDay === null || !hasHours(copySourceDay) || copyDest.size === 0) {
      setCopyError("Choose a source day with working hours and at least one destination day.");
      return;
    }
    const overwrites = [...copyDest].filter((day) => hasHours(day));
    if (overwrites.length > 0 && !copyOverwriteConfirmed) {
      setCopyOverwriteConfirmed(true);
      setCopyError("");
      return;
    }
    applyCopy([...copyDest]);
  }

  // ---- Copy breaks to other days ----
  function getDayBreaks(dayOfWeek) {
    return availability?.breaks.filter((item) => item.dayOfWeek === dayOfWeek) ?? [];
  }
  function hasBreaks(dayOfWeek) {
    return getDayBreaks(dayOfWeek).length > 0;
  }
  function breaksFitInWorkingHours(dayOfWeek, breaks) {
    const range = getDayRange(dayOfWeek);
    if (!range) return false;
    const rangeStart = timeToMinutes(range.startTime);
    const rangeEnd = timeToMinutes(range.endTime);
    return breaks.every((b) => {
      const start = timeToMinutes(b.startTime);
      const end = timeToMinutes(b.endTime);
      return start !== null && end !== null && rangeStart <= start && end <= rangeEnd;
    });
  }

  function openBreakCopyModal() {
    setBreakCopyError("");
    const sourceOptions = WEEKDAYS.map((_, index) => index).filter(hasBreaks);
    if (sourceOptions.length === 0) {
      setBreakCopyError("Configure breaks for at least one day before copying.");
      return;
    }
    setBreakCopySourceDay(sourceOptions[0]);
    setBreakCopyDest(new Set());
    setBreakCopyOverwriteConfirmed(false);
    setBreakCopyModalOpen(true);
  }

  function toggleBreakDest(dayOfWeek) {
    setBreakCopyDest((current) => {
      const next = new Set(current);
      if (next.has(dayOfWeek)) next.delete(dayOfWeek);
      else next.add(dayOfWeek);
      return next;
    });
    setBreakCopyOverwriteConfirmed(false);
  }

  function selectAllBreakDest() {
    setBreakCopyDest(new Set(WEEKDAYS.map((_, index) => index).filter((index) => index !== breakCopySourceDay)));
    setBreakCopyOverwriteConfirmed(false);
  }
  function selectNoneBreakDest() {
    setBreakCopyDest(new Set());
    setBreakCopyOverwriteConfirmed(false);
  }

  function applyBreakCopy(destinations) {
    const sourceBreaks = getDayBreaks(breakCopySourceDay);
    if (sourceBreaks.length === 0) return;
    for (const dayOfWeek of destinations) {
      if (!breaksFitInWorkingHours(dayOfWeek, sourceBreaks)) {
        setBreakCopyError(
          `Cannot copy breaks to ${WEEKDAYS[dayOfWeek]}: breaks fall outside that day's working hours.`,
        );
        return;
      }
    }
    const nextBreaks = availability.breaks.filter(
      (item) => !destinations.includes(item.dayOfWeek),
    );
    for (const dayOfWeek of destinations) {
      for (const brk of sourceBreaks) {
        nextBreaks.push({ dayOfWeek, startTime: brk.startTime, endTime: brk.endTime });
      }
    }
    nextBreaks.sort(
      (a, b) =>
        a.dayOfWeek - b.dayOfWeek ||
        (timeToMinutes(a.startTime) ?? 0) - (timeToMinutes(b.startTime) ?? 0),
    );
    setAvailability((current) => ({ ...current, breaks: nextBreaks }));
    setNotice(`Breaks copied to ${destinations.length} day(s). Click Save availability to persist.`);
    setBreakCopyModalOpen(false);
    setBreakCopyDest(new Set());
    setBreakCopyOverwriteConfirmed(false);
  }

  function handleApplyBreakCopy() {
    if (breakCopySourceDay === null || !hasBreaks(breakCopySourceDay) || breakCopyDest.size === 0) {
      setBreakCopyError("Choose a source day with breaks and at least one destination day.");
      return;
    }
    const overwrites = [...breakCopyDest].filter((day) => hasBreaks(day));
    if (overwrites.length > 0 && !breakCopyOverwriteConfirmed) {
      setBreakCopyOverwriteConfirmed(true);
      setBreakCopyError("");
      return;
    }
    applyBreakCopy([...breakCopyDest]);
  }

  if (loading) return <p role="status">Loading doctor availability…</p>;
  if (!availability) return error ? <p role="alert">{error}</p> : null;

  return (
    <section className="smart-availability">
      <h2>Manage availability</h2>
      <p>Changes apply immediately to future bookable slots. Existing appointments remain on the calendar.</p>
      <form onSubmit={saveAvailability}>
        <label>
          Appointment length
          <select
            value={availability.slotDurationMinutes}
            onChange={(event) => setAvailability({
              ...availability,
              slotDurationMinutes: Number(event.target.value),
            })}
          >
            {[15, 20, 30, 45, 60, 90, 120].map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} minutes</option>
            ))}
          </select>
        </label>
        <h3>Weekly working hours</h3>
        <button
          type="button"
          className="copy-hours-button"
          onClick={openCopyModal}
          disabled={saving}
          aria-label="Copy working hours to other days"
        >
          Copy hours to other days
        </button>
        <div className="smart-working-hours">
          {WEEKDAYS.map((day, dayOfWeek) => {
            const range = availability.workingHours.find((item) => item.dayOfWeek === dayOfWeek);
            return (
              <div className="smart-working-row" key={day}>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(range)}
                    onChange={() => updateHours(dayOfWeek, "enabled", !range)}
                  />
                  {day}
                </label>
                {range ? (
                  <>
                    <input
                      type="time"
                      aria-label={`${day} start`}
                      value={range.startTime}
                      onChange={(event) => updateHours(dayOfWeek, "startTime", event.target.value)}
                    />
                    <span>to</span>
                    <input
                      type="time"
                      aria-label={`${day} end`}
                      value={range.endTime}
                      onChange={(event) => updateHours(dayOfWeek, "endTime", event.target.value)}
                    />
                  </>
                ) : <span>Not working</span>}
              </div>
            );
          })}
        </div>
        <h3>Weekly breaks</h3>
        <button
          type="button"
          className="break-copy-button"
          onClick={openBreakCopyModal}
          disabled={saving}
          aria-label="Copy breaks to other days"
        >
          Copy breaks to other days
        </button>
        <div className="smart-inline-form">
          <select
            value={breakInput.dayOfWeek}
            onChange={(event) => setBreakInput({ ...breakInput, dayOfWeek: event.target.value })}
            aria-label="Break weekday"
          >
            {WEEKDAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}
          </select>
          <input type="time" aria-label="Break start" value={breakInput.startTime} onChange={(event) => setBreakInput({ ...breakInput, startTime: event.target.value })} />
          <input type="time" aria-label="Break end" value={breakInput.endTime} onChange={(event) => setBreakInput({ ...breakInput, endTime: event.target.value })} />
          <button type="button" onClick={addBreak}>Add break</button>
        </div>
        <ul className="smart-exception-list">
          {availability.breaks.map((item, index) => (
            <li key={`${item.dayOfWeek}-${item.startTime}-${index}`}>
              {WEEKDAYS[item.dayOfWeek]} {item.startTime}–{item.endTime}
              <button type="button" onClick={() => setAvailability({
                ...availability,
                breaks: availability.breaks.filter((_, itemIndex) => itemIndex !== index),
              })}>Remove</button>
            </li>
          ))}
        </ul>
        <h3>Blocked dates and unavailable periods</h3>
        <div className="smart-inline-form">
          <input type="date" value={blockedDate} onChange={(event) => setBlockedDate(event.target.value)} aria-label="Date to block" />
          <button type="button" onClick={addBlockedDate}>Block full date</button>
        </div>
        <ul className="smart-exception-list">
          {availability.blockedDates.map((date) => (
            <li key={date}>{displayDate(date)}<button type="button" onClick={() => setAvailability({
              ...availability,
              blockedDates: availability.blockedDates.filter((item) => item !== date),
            })}>Remove</button></li>
          ))}
        </ul>
        <div className="smart-inline-form">
          <input type="date" value={period.date} onChange={(event) => setPeriod({ ...period, date: event.target.value })} aria-label="Unavailable date" />
          <input type="time" value={period.startTime} onChange={(event) => setPeriod({ ...period, startTime: event.target.value })} aria-label="Unavailable start" />
          <input type="time" value={period.endTime} onChange={(event) => setPeriod({ ...period, endTime: event.target.value })} aria-label="Unavailable end" />
          <button type="button" onClick={addUnavailablePeriod}>Add unavailable period</button>
        </div>
        <ul className="smart-exception-list">
          {availability.unavailablePeriods.map((item, index) => (
            <li key={`${item.date}-${item.startTime}-${index}`}>
              {displayDate(item.date)} {item.startTime}–{item.endTime}
              <button type="button" onClick={() => setAvailability({
                ...availability,
                unavailablePeriods: availability.unavailablePeriods.filter((_, itemIndex) => itemIndex !== index),
              })}>Remove</button>
            </li>
          ))}
        </ul>
        {error ? <p role="alert">{error}</p> : null}
        {notice ? <p role="status">{notice}</p> : null}
        <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save availability"}</button>
      </form>

      {copyModalOpen && (
        <div className="copy-overlay" onClick={() => setCopyModalOpen(false)}>
          <div
            className="copy-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Copy hours to other days"
          >
            <div className="copy-header">
              <h2>Copy hours to other days</h2>
              <button type="button" className="copy-close" onClick={() => setCopyModalOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
            {copyError && <p className="copy-error">{copyError}</p>}
            {copySourceDay !== null && (
              <>
                <label className="copy-source-label">
                  Source day
                  <select
                    value={copySourceDay}
                    onChange={(event) => {
                      setCopySourceDay(Number(event.target.value));
                      setCopyOverwriteConfirmed(false);
                    }}
                    disabled={saving}
                  >
                    {WEEKDAYS.map((day, index) =>
                      hasHours(index) ? (
                        <option key={index} value={index}>
                          {day}
                        </option>
                      ) : null,
                    )}
                  </select>
                  {getDayRange(copySourceDay) && (
                    <span className="copy-source-times">
                      {getDayRange(copySourceDay).startTime} – {getDayRange(copySourceDay).endTime}
                    </span>
                  )}
                </label>
                <p className="copy-desc">
                  The selected days will receive the same working hours as{" "}
                  <strong>{WEEKDAYS[copySourceDay]}</strong>.
                </p>
                <div className="copy-select-all">
                  <button type="button" onClick={selectAllDest} disabled={saving || copyDest.size === WEEKDAYS.length - 1}>
                    Select All
                  </button>
                  <button type="button" onClick={selectNoneDest} disabled={saving || copyDest.size === 0}>
                    Select None
                  </button>
                </div>
                <div className="copy-dest-list">
                  {WEEKDAYS.map((day, index) => {
                    if (index === copySourceDay) return null;
                    const alreadyHas = hasHours(index);
                    return (
                      <label key={day} className={alreadyHas ? "copy-dest-has-hours" : ""}>
                        <input
                          type="checkbox"
                          checked={copyDest.has(index)}
                          onChange={() => toggleDest(index)}
                          disabled={saving}
                        />
                        {day}{alreadyHas ? " (already has hours)" : ""}
                      </label>
                    );
                  })}
                </div>
                {copyOverwriteConfirmed && (
                  <p className="copy-confirm">
                    Some selected days already have working hours and will be overwritten. Click Apply to confirm.
                  </p>
                )}
                <div className="copy-actions">
                  <button type="button" className="copy-btn-cancel" onClick={() => setCopyModalOpen(false)} disabled={saving}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="copy-btn-apply"
                    onClick={handleApplyCopy}
                    disabled={
                      saving ||
                      copySourceDay === null ||
                      !hasHours(copySourceDay) ||
                      copyDest.size === 0
                    }
                  >
                    {saving ? "Applying…" : "Apply to selected days"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {breakCopyModalOpen && (
        <div className="break-copy-overlay" onClick={() => setBreakCopyModalOpen(false)}>
          <div
            className="break-copy-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Copy breaks to other days"
          >
            <div className="copy-header">
              <h2>Copy breaks to other days</h2>
              <button type="button" className="copy-close" onClick={() => setBreakCopyModalOpen(false)} aria-label="Close">
                ✕
              </button>
            </div>
            {breakCopyError && <p className="copy-error">{breakCopyError}</p>}
            {breakCopySourceDay !== null && (
              <>
                <label className="copy-source-label">
                  Source day
                  <select
                    value={breakCopySourceDay}
                    onChange={(event) => {
                      setBreakCopySourceDay(Number(event.target.value));
                      setBreakCopyOverwriteConfirmed(false);
                    }}
                    disabled={saving}
                  >
                    {WEEKDAYS.map((day, index) =>
                      hasBreaks(index) ? (
                        <option key={index} value={index}>
                          {day}
                        </option>
                      ) : null,
                    )}
                  </select>
                  {getDayBreaks(breakCopySourceDay).length > 0 && (
                    <span className="copy-source-times">
                      {getDayBreaks(breakCopySourceDay)
                        .map((b) => `${b.startTime}–${b.endTime}`)
                        .join(", ")}
                    </span>
                  )}
                </label>
                <p className="copy-desc">
                  The selected days will receive the same break(s) as{" "}
                  <strong>{WEEKDAYS[breakCopySourceDay]}</strong>. Existing breaks on
                  selected days will be replaced.
                </p>
                <div className="copy-select-all">
                  <button type="button" onClick={selectAllBreakDest} disabled={saving || breakCopyDest.size === WEEKDAYS.length - 1}>
                    Select All
                  </button>
                  <button type="button" onClick={selectNoneBreakDest} disabled={saving || breakCopyDest.size === 0}>
                    Select None
                  </button>
                </div>
                <div className="break-copy-dest-list">
                  {WEEKDAYS.map((day, index) => {
                    if (index === breakCopySourceDay) return null;
                    const alreadyHas = hasBreaks(index);
                    return (
                      <label key={day} className={alreadyHas ? "copy-dest-has-hours" : ""}>
                        <input
                          type="checkbox"
                          checked={breakCopyDest.has(index)}
                          onChange={() => toggleBreakDest(index)}
                          disabled={saving}
                        />
                        {day}{alreadyHas ? " (already has breaks)" : ""}
                      </label>
                    );
                  })}
                </div>
                {breakCopyOverwriteConfirmed && (
                  <p className="copy-confirm">
                    Some selected days already have breaks and will be replaced. Click Apply to confirm.
                  </p>
                )}
                <div className="copy-actions">
                  <button type="button" className="copy-btn-cancel" onClick={() => setBreakCopyModalOpen(false)} disabled={saving}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="copy-btn-apply"
                    onClick={handleApplyBreakCopy}
                    disabled={
                      saving ||
                      breakCopySourceDay === null ||
                      !hasBreaks(breakCopySourceDay) ||
                      breakCopyDest.size === 0
                    }
                  >
                    {saving ? "Applying…" : "Apply to selected days"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default function AppointmentDashboard({ role }) {
  const doctorView = role === "doctor";
  const [appointments, setAppointments] = useState([]);
  const [loadedView, setLoadedView] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rescheduling, setRescheduling] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [acting, setActing] = useState(false);
  const viewKey = doctorView ? "doctor" : "patient";
  const loading = loadedView !== viewKey;

  async function loadAppointments() {
    setRefreshing(true);
    setError("");
    try {
      const endpoint = doctorView ? "/appointment/doctor" : "/appointment/mine";
      const { data } = await axios.get(`${API_BASE}${endpoint}`, authConfig());
      setAppointments(data.appointments ?? []);
    } catch (err) {
      setError(err.response?.data?.error ?? "Appointments could not be loaded.");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    const endpoint = doctorView ? "/appointment/doctor" : "/appointment/mine";
    axios.get(`${API_BASE}${endpoint}`, authConfig())
      .then(({ data }) => {
        if (!active) return;
        setAppointments(data.appointments ?? []);
        setError("");
        setLoadedView(viewKey);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error ?? "Appointments could not be loaded.");
        setLoadedView(viewKey);
      });
    return () => { active = false; };
  }, [viewKey, doctorView]);

  const ACTIVE_STATUSES = ["pending", "accepted", "alternate_requested"];
  const today = todayLocalISO();

  const sortedAppointments = useMemo(
    () => [...appointments].sort((a, b) =>
      `${a.appointmentDate} ${a.appointmentTime}`.localeCompare(
        `${b.appointmentDate} ${b.appointmentTime}`
      )
    ),
    [appointments]
  );

  // Doctor home view: Today's Appointments and Upcoming Appointments only.
  const todaysAppointments = sortedAppointments.filter(
    (item) =>
      item.appointmentDate === today && ACTIVE_STATUSES.includes(item.status)
  );
  const upcomingAppointments = sortedAppointments.filter(
    (item) =>
      item.appointmentDate > today && ACTIVE_STATUSES.includes(item.status)
  );

  // Patient view keeps the previous upcoming / past split.
  const patientUpcoming = sortedAppointments.filter(
    (item) =>
      ["pending", "accepted"].includes(item.status) &&
      item.appointmentDate >= today
  );
  const patientPast = sortedAppointments.filter(
    (item) => !patientUpcoming.includes(item)
  );

  function renderDoctorItem(appointment) {
    return (
      <AppointmentItem
        key={appointment._id}
        appointment={appointment}
        doctorView={doctorView}
        onCancel={(item) => {
          if (
            window.confirm("Cancel this appointment? The booking history will be kept.")
          ) {
            mutate(item, "cancel");
          }
        }}
        onComplete={(item) => mutate(item, "complete")}
        onReschedule={beginReschedule}
      />
    );
  }

  function renderPatientItem(appointment) {
    return (
      <AppointmentItem
        key={appointment._id}
        appointment={appointment}
        doctorView={doctorView}
        onCancel={() => {}}
        onComplete={() => {}}
        onReschedule={() => {}}
      />
    );
  }

  async function mutate(appointment, action, payload = {}) {
    if (acting) return;
    setActing(true);
    setError("");
    setNotice("");
    try {
      const { data } = await axios.patch(
        `${API_BASE}/appointment/${appointment._id}/${action}`,
        payload,
        authConfig()
      );
      setRescheduling(null);
      setNotice(data.notificationWarning || (
        action === "complete"
          ? "Appointment marked completed."
          : action === "cancel"
            ? "Appointment cancelled. Its history has been preserved."
            : "Appointment rescheduled and confirmed."
      ));
      await loadAppointments();
    } catch (err) {
      setError(err.response?.data?.error ?? "The appointment could not be updated.");
    } finally {
      setActing(false);
    }
  }

  async function loadSlots(date) {
    setRescheduleDate(date);
    setSelectedSlot("");
    setAvailableSlots([]);
    if (!date || !rescheduling?.doctorId) return;
    try {
      const { data } = await axios.get(
        `${API_BASE}/doctor/${rescheduling.doctorId}/availability`,
        { params: { date }, ...authConfig() }
      );
      setAvailableSlots(data.availableSlots ?? []);
    } catch (err) {
      setError(err.response?.data?.error ?? "Available times could not be loaded.");
    }
  }

  function beginReschedule(appointment) {
    setError("");
    setRescheduleDate("");
    setSelectedSlot("");
    setAvailableSlots([]);
    setRescheduling(appointment);
  }

  return (
    <section className="smart-appointments" aria-labelledby="smart-appointments-title">
      <div className="smart-section-heading">
        <div>
          <span className="care-eyebrow">APPOINTMENTS</span>
          <h2 id="smart-appointments-title">
            {doctorView ? "Your schedule" : "Your appointments"}
          </h2>
        </div>
        <button type="button" onClick={loadAppointments} disabled={loading || refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {notice ? <p role="status">{notice}</p> : null}
      {error ? <p className="smart-appointment-error" role="alert">{error}</p> : null}
      {loading ? <p role="status">Loading appointments…</p> : null}
      {!loading && !error ? (
        <>
          {doctorView ? (
            <>
              <h3>Today's Appointments</h3>
              {todaysAppointments.length ? (
                todaysAppointments.map(renderDoctorItem)
              ) : <p>No appointments today.</p>}
              <h3>Upcoming Appointments</h3>
              {upcomingAppointments.length ? (
                upcomingAppointments.map(renderDoctorItem)
              ) : <p>No upcoming appointments.</p>}
            </>
          ) : (
            <>
              <h3>Upcoming</h3>
              {patientUpcoming.length ? (
                patientUpcoming.map(renderPatientItem)
              ) : <p>No upcoming appointments.</p>}
              <h3>Past and cancelled</h3>
              {patientPast.length ? (
                patientPast.map(renderPatientItem)
              ) : <p>No past appointments.</p>}
            </>
          )}
        </>
      ) : null}
      {rescheduling ? (
        <div className="smart-reschedule">
          <h3>Reschedule appointment</h3>
          <label>
            New date
            <input
              type="date"
              min={todayLocalISO()}
              value={rescheduleDate}
              onChange={(event) => loadSlots(event.target.value)}
            />
          </label>
          {availableSlots.length ? (
            <label>
              Available time
              <select value={selectedSlot} onChange={(event) => setSelectedSlot(event.target.value)}>
                <option value="">Select a time</option>
                {availableSlots.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </label>
          ) : rescheduleDate ? <p>No available times for this date.</p> : null}
          <button
            type="button"
            disabled={!rescheduleDate || !selectedSlot || acting}
            onClick={() => mutate(rescheduling, "reschedule", {
              appointmentDate: rescheduleDate,
              appointmentTime: selectedSlot,
            })}
          >
            {acting ? "Saving…" : "Confirm reschedule"}
          </button>
          <button type="button" onClick={() => setRescheduling(null)}>Keep current time</button>
        </div>
      ) : null}
    </section>
  );
}
