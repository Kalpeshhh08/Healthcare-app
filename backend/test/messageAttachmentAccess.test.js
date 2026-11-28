const assert = require("node:assert/strict");
const test = require("node:test");
const Message = require("../models/message");
const Doctor = require("../models/doctor");
const User = require("../models/user");
const Connection = require("../models/connection");
const { handleGetMessageAttachment } = require("../controllers/message");

function queryResult(value) {
  return {
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(value);
    },
  };
}

function response() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    sendFile(filename, options, callback) {
      this.sentFile = { filename, options };
      callback(null);
      return this;
    },
  };
}

test("attachment access is limited to the sender, recipient, or connected doctor", async (t) => {
  const originalMethods = {
    messageFindOne: Message.findOne,
    doctorFindOne: Doctor.findOne,
    doctorFindById: Doctor.findById,
    userFindOne: User.findOne,
    connectionFindOne: Connection.findOne,
  };
  t.after(() => {
    Message.findOne = originalMethods.messageFindOne;
    Doctor.findOne = originalMethods.doctorFindOne;
    Doctor.findById = originalMethods.doctorFindById;
    User.findOne = originalMethods.userFindOne;
    Connection.findOne = originalMethods.connectionFindOne;
  });

  const patientEmail = "patient@example.test";
  const doctorEmail = "doctor@example.test";
  const doctorId = "0123456789abcdef01234567";
  const patientId = "abcdef0123456789abcdef01";
  const patientFile = "1710000000000-patient-report.pdf";
  const doctorFile = "1710000000001-doctor-note.pdf";
  const messages = new Map([
    [`/uploads/${patientFile}`, {
      senderEmail: patientEmail,
      doctorId,
    }],
    [`/uploads/${doctorFile}`, {
      senderEmail: doctorEmail,
      recipientEmail: patientEmail,
      doctorId,
    }],
  ]);
  const doctor = {
    _id: doctorId,
    registeredBy: doctorEmail,
    approvalStatus: "approved",
    isActive: true,
  };

  Message.findOne = ({ fileUrl }) => queryResult(messages.get(fileUrl) ?? null);
  Doctor.findOne = ({ _id, registeredBy }) =>
    queryResult(_id === doctorId && registeredBy === doctorEmail ? doctor : null);
  Doctor.findById = (id) => queryResult(String(id) === doctorId ? doctor : null);
  User.findOne = ({ email }) =>
    queryResult(email === patientEmail ? { _id: patientId } : null);
  Connection.findOne = ({ patientId: requestedPatientId, doctorId: requestedDoctorId }) =>
    queryResult(requestedPatientId === patientId && requestedDoctorId === doctorId
      ? { _id: "connection-id" }
      : null);

  async function getAttachment(filename, email, role, id) {
    const res = response();
    await handleGetMessageAttachment({
      params: { filename },
      user: { email, role, _id: id },
    }, res);
    return res;
  }

  const patientOwner = await getAttachment(patientFile, patientEmail, "patient", patientId);
  assert.equal(patientOwner.statusCode, 200);
  assert.equal(patientOwner.sentFile.filename, patientFile);
  assert.equal(patientOwner.sentFile.options.headers["Cache-Control"], "private, no-store");

  const conversationDoctor = await getAttachment(patientFile, doctorEmail, "doctor", "doctor-user-id");
  assert.equal(conversationDoctor.statusCode, 200);
  assert.equal(conversationDoctor.sentFile.filename, patientFile);

  const messageRecipient = await getAttachment(doctorFile, patientEmail, "patient", patientId);
  assert.equal(messageRecipient.statusCode, 200);
  assert.equal(messageRecipient.sentFile.filename, doctorFile);

  const unrelatedUser = await getAttachment(patientFile, "other@example.test", "patient", "other-id");
  assert.equal(unrelatedUser.statusCode, 404);
  assert.equal(unrelatedUser.sentFile, undefined);

  const invalidPath = await getAttachment("..%2Fprivate.pdf", patientEmail, "patient", patientId);
  assert.equal(invalidPath.statusCode, 404);
  assert.equal(invalidPath.sentFile, undefined);
});
