import test from "node:test";
import assert from "node:assert/strict";
import {
  getDoctorVerificationState,
  shouldShowDoctorVerification,
} from "./doctorVerificationRouting.js";

test("normal patients and newly signed-up users bypass doctor verification", () => {
  assert.equal(
    shouldShowDoctorVerification({
      role: "patient",
      doctorApprovalStatus: null,
      doctorProfileActive: null,
    }),
    false
  );

  // Even if legacy/stale API payloads report doctorProfileActive: false with no application
  assert.equal(
    shouldShowDoctorVerification({
      role: "patient",
      doctorApprovalStatus: null,
      doctorProfileActive: false,
    }),
    false
  );

  assert.equal(
    shouldShowDoctorVerification({
      role: "patient",
    }),
    false
  );
});

test("pending, rejected, and removed doctor applicants see the corresponding verification state", () => {
  assert.equal(
    getDoctorVerificationState({
      role: "patient",
      doctorApprovalStatus: "pending",
      doctorProfileActive: true,
    }),
    "pending"
  );

  assert.equal(
    getDoctorVerificationState({
      role: "patient",
      doctorApprovalStatus: "rejected",
      doctorProfileActive: true,
    }),
    "rejected"
  );

  assert.equal(
    getDoctorVerificationState({
      role: "patient",
      doctorApprovalStatus: "approved",
      doctorProfileActive: false,
    }),
    "removed"
  );
});

test("approved active doctors and admins go directly to their dashboards", () => {
  assert.equal(
    shouldShowDoctorVerification({
      role: "doctor",
      doctorApprovalStatus: "approved",
      doctorProfileActive: true,
    }),
    false
  );

  assert.equal(
    shouldShowDoctorVerification({
      role: "admin",
      doctorApprovalStatus: null,
      doctorProfileActive: null,
    }),
    false
  );

  assert.equal(
    shouldShowDoctorVerification({
      role: "root_owner",
      doctorApprovalStatus: null,
      doctorProfileActive: null,
    }),
    false
  );
});
