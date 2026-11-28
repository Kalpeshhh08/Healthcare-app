const test = require("node:test");
const assert = require("node:assert/strict");
const Appointment = require("../models/appointment");
const Doctor = require("../models/doctor");
const User = require("../models/user");
const {
  handleMyAppointments,
  handleDoctorAppointments,
  handleGetAppointmentDetail,
  buildAppointmentHistoryFilter,
  parsePagination,
  escapeRegex,
} = require("../controllers/appointment");

const patientId = "0123456789abcdef01234567";
const doctorId = "abcdef0123456789abcdef0123";
const patientEmail = "patient@example.test";
const doctorEmail = "doctor@example.test";
const adminEmail = "admin@example.test";

const savedAppointment = {
  _id: "0123456789abcdef01234567",
  patientId,
  doctorId,
  appointmentDate: "2026-12-01",
  appointmentTime: "09:00 AM",
  status: "accepted",
  visitReason: "Checkup",
  history: [
    {
      event: "booked",
      actorId: patientId,
      actorRole: "patient",
      toDate: "2026-12-01",
      toTime: "09:00 AM",
      occurredAt: new Date("2026-11-01T10:00:00Z"),
    },
  ],
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-01T10:00:00Z"),
};

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function mockPatientUser(t) {
  t.mock.method(User, "findOne", () => ({
    select() { return this; },
    async lean() { return { role: "patient", accountStatus: "active" }; },
  }));
}

function mockDoctorUser(t) {
  t.mock.method(User, "findOne", () => ({
    select() { return this; },
    async lean() { return { role: "doctor", accountStatus: "active" }; },
  }));
  t.mock.method(Doctor, "findOne", () => ({
    select() { return this; },
    async lean() { return null; },
  }));
}

function mockAdminUser(t) {
  t.mock.method(User, "findOne", () => ({
    select() { return this; },
    async lean() { return { role: "admin", accountStatus: "active" }; },
  }));
}

function mockAppointmentFind(appointments = []) {
  return {
    select() { return this; },
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    async lean() { return appointments; },
  };
}

function mockAppointmentFindById(appointment) {
  return {
    populate() { return this; },
    async lean() { return appointment; },
    exec() { return Promise.resolve(appointment); },
  };
}

// --- buildAppointmentHistoryFilter ---

test("buildAppointmentHistoryFilter returns empty filter when no params", () => {
  assert.deepEqual(buildAppointmentHistoryFilter({}), {});
});

test("buildAppointmentHistoryFilter includes status", () => {
  assert.deepEqual(
    buildAppointmentHistoryFilter({ status: "completed" }),
    { status: "completed" }
  );
});

test("buildAppointmentHistoryFilter includes date range", () => {
  assert.deepEqual(
    buildAppointmentHistoryFilter({ startDate: "2026-01-01", endDate: "2026-12-31" }),
    { appointmentDate: { $gte: "2026-01-01", $lte: "2026-12-31" } }
  );
});

test("buildAppointmentHistoryFilter includes only startDate", () => {
  assert.deepEqual(
    buildAppointmentHistoryFilter({ startDate: "2026-01-01" }),
    { appointmentDate: { $gte: "2026-01-01" } }
  );
});

test("buildAppointmentHistoryFilter includes only endDate", () => {
  assert.deepEqual(
    buildAppointmentHistoryFilter({ endDate: "2026-12-31" }),
    { appointmentDate: { $lte: "2026-12-31" } }
  );
});

test("buildAppointmentHistoryFilter includes doctorIds", () => {
  assert.deepEqual(
    buildAppointmentHistoryFilter({ doctorIds: [doctorId] }),
    { doctorId: { $in: [doctorId] } }
  );
});

test("buildAppointmentHistoryFilter ignores empty doctorIds", () => {
  assert.deepEqual(buildAppointmentHistoryFilter({ doctorIds: [] }), {});
});

// --- parsePagination ---

test("parsePagination defaults to page 1 limit 20", () => {
  const { page, limit } = parsePagination(undefined, undefined);
  assert.equal(page, 1);
  assert.equal(limit, 20);
});

test("parsePagination clamps limit to max 100", () => {
  const { limit } = parsePagination(1, 200);
  assert.equal(limit, 100);
});

test("parsePagination clamps limit to min 1", () => {
  const { limit } = parsePagination(1, 0);
  assert.equal(limit, 1);
});

test("parsePagination clamps page to min 1", () => {
  const { page } = parsePagination(-5, 20);
  assert.equal(page, 1);
});

test("escapeRegex makes search input literal", () => {
  assert.equal(escapeRegex("Dr. (Smith)+"), "Dr\\. \\(Smith\\)\\+");
});

// --- handleMyAppointments ---

test("handleMyAppointments returns 403 for non-patient roles", async (t) => {
  t.mock.method(User, "findOne", () => ({
    select() { return this; },
    async lean() { return { role: "admin", accountStatus: "active" }; },
  }));

  const response = createResponse();
  await handleMyAppointments(
    { user: { _id: "admin-id", email: adminEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 403);
});

test("handleMyAppointments returns appointments for patient", async (t) => {
  mockPatientUser(t);
  t.mock.method(Appointment, "find", () => mockAppointmentFind([savedAppointment]));
  t.mock.method(Appointment, "countDocuments", async () => 1);

  const response = createResponse();
  await handleMyAppointments(
    { user: { _id: patientId, email: patientEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.appointments.length, 1);
  assert.equal(response.body.appointments[0]._id, savedAppointment._id);
  assert.equal(response.body.total, 1);
});

test("handleMyAppointments passes patientId filter for ownership", async (t) => {
  let capturedFilter;
  mockPatientUser(t);
  t.mock.method(Appointment, "find", (filter) => {
    capturedFilter = filter;
    return mockAppointmentFind([]);
  });
  t.mock.method(Appointment, "countDocuments", async () => 0);

  const response = createResponse();
  await handleMyAppointments(
    { user: { _id: patientId, email: patientEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(String(capturedFilter.patientId), patientId);
});

test("handleMyAppointments filters by status", async (t) => {
  let capturedFilter;
  mockPatientUser(t);
  t.mock.method(Appointment, "find", (filter) => {
    capturedFilter = filter;
    return mockAppointmentFind([]);
  });
  t.mock.method(Appointment, "countDocuments", async () => 0);

  const response = createResponse();
  await handleMyAppointments(
    { user: { _id: patientId, email: patientEmail }, query: { status: "completed" } },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(capturedFilter.status, "completed");
});

test("handleMyAppointments filters by date range", async (t) => {
  let capturedFilter;
  mockPatientUser(t);
  t.mock.method(Appointment, "find", (filter) => {
    capturedFilter = filter;
    return mockAppointmentFind([]);
  });
  t.mock.method(Appointment, "countDocuments", async () => 0);

  const response = createResponse();
  await handleMyAppointments(
    {
      user: { _id: patientId, email: patientEmail },
      query: { startDate: "2026-01-01", endDate: "2026-06-30" },
    },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(capturedFilter.appointmentDate.$gte, "2026-01-01");
  assert.equal(capturedFilter.appointmentDate.$lte, "2026-06-30");
});

// --- handleDoctorAppointments ---

test("handleDoctorAppointments returns 403 for non-doctor roles", async (t) => {
  mockPatientUser(t);

  const response = createResponse();
  await handleDoctorAppointments(
    { user: { _id: patientId, email: patientEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 403);
});

test("handleDoctorAppointments returns appointments for authorized doctor", async (t) => {
  const doctorProfile = {
    _id: doctorId,
    registeredBy: doctorEmail,
    approvalStatus: "approved",
    isActive: true,
    isAvailable: true,
  };
  mockDoctorUser(t);
  t.mock.method(Doctor, "findOne", () => ({
    select() { return this; },
    async lean() { return doctorProfile; },
  }));
  t.mock.method(Appointment, "find", () => mockAppointmentFind([savedAppointment]));
  t.mock.method(Appointment, "countDocuments", async () => 1);

  const response = createResponse();
  await handleDoctorAppointments(
    { user: { _id: doctorId, email: doctorEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.appointments.length, 1);
  assert.equal(response.body.doctorId, doctorId);
});

test("handleDoctorAppointments passes doctorId filter", async (t) => {
  let capturedFilter;
  const doctorProfile = {
    _id: doctorId,
    registeredBy: doctorEmail,
    approvalStatus: "approved",
    isActive: true,
    isAvailable: true,
  };
  mockDoctorUser(t);
  t.mock.method(Doctor, "findOne", () => ({
    select() { return this; },
    async lean() { return doctorProfile; },
  }));
  t.mock.method(Appointment, "find", (filter) => {
    capturedFilter = filter;
    return mockAppointmentFind([]);
  });
  t.mock.method(Appointment, "countDocuments", async () => 0);

  const response = createResponse();
  await handleDoctorAppointments(
    { user: { _id: doctorId, email: doctorEmail }, query: {} },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(String(capturedFilter.doctorId), doctorId);
});

// --- handleGetAppointmentDetail ---

test("handleGetAppointmentDetail returns 403 for non-patient/doctor", async (t) => {
  mockAdminUser(t);

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: "admin-id", email: adminEmail }, params: { id: savedAppointment._id } },
    response
  );
  assert.equal(response.statusCode, 403);
});

test("handleGetAppointmentDetail returns 404 for invalid id", async (t) => {
  mockPatientUser(t);

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: patientId, email: patientEmail }, params: { id: "not-an-id" } },
    response
  );
  assert.equal(response.statusCode, 404);
});

test("handleGetAppointmentDetail returns 404 when appointment not found", async (t) => {
  mockPatientUser(t);
  t.mock.method(Appointment, "findById", () => mockAppointmentFindById(null));

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: patientId, email: patientEmail }, params: { id: savedAppointment._id } },
    response
  );
  assert.equal(response.statusCode, 404);
});

test("handleGetAppointmentDetail returns 403 when patient accesses another patient's appointment", async (t) => {
  const otherPatientId = "other-patient-id";
  const apptWithOtherPatient = { ...savedAppointment, patientId: otherPatientId };
  mockPatientUser(t);
  t.mock.method(Appointment, "findById", () =>
    mockAppointmentFindById({ ...apptWithOtherPatient, patientId: { _id: otherPatientId } })
  );

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: patientId, email: patientEmail }, params: { id: savedAppointment._id } },
    response
  );
  assert.equal(response.statusCode, 403);
});

test("handleGetAppointmentDetail returns appointment detail for owning patient", async (t) => {
  mockPatientUser(t);
  const populatedAppt = {
    ...savedAppointment,
    patientId: { _id: patientId },
    doctorId: { _id: doctorId, name: "Dr Ada", specialist: "Cardiologist", clinicName: "Heart Clinic" },
  };
  t.mock.method(Appointment, "findById", () => mockAppointmentFindById(populatedAppt));

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: patientId, email: patientEmail }, params: { id: savedAppointment._id } },
    response
  );
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.appointment._id, savedAppointment._id);
  assert.equal(response.body.appointment.doctorName, "Dr Ada");
  assert.equal(response.body.appointment.status, "accepted");
  assert.equal(response.body.appointment.history.length, 1);
  assert.equal(response.body.appointment.history[0].event, "booked");
});

test("handleGetAppointmentDetail returns 403 when doctor accesses another doctor's appointment", async (t) => {
  const otherDoctorId = "other-doctor-id";
  const doctorProfile = {
    _id: doctorId,
    registeredBy: doctorEmail,
    approvalStatus: "approved",
    isActive: true,
    isAvailable: true,
  };
  mockDoctorUser(t);
  t.mock.method(Doctor, "findOne", () => ({
    select() { return this; },
    async lean() { return doctorProfile; },
  }));
  t.mock.method(Appointment, "findById", () =>
    mockAppointmentFindById({ ...savedAppointment, doctorId: { _id: otherDoctorId }, patientId: { _id: patientId } })
  );

  const response = createResponse();
  await handleGetAppointmentDetail(
    { user: { _id: doctorId, email: doctorEmail }, params: { id: savedAppointment._id } },
    response
  );
  assert.equal(response.statusCode, 403);
});
