/**
 * Determines whether a signed-in user should be shown the doctor verification
 * status page (/doctor/verification).
 *
 * Normal patients and newly signed-up users have no doctor application
 * (doctorApprovalStatus === null/undefined) and must go straight to /dashboard.
 */
export function getDoctorVerificationState(user) {
  if (!user) return null;

  const role = user.effectiveRole ?? user.role;
  if (!["patient", "doctor"].includes(role)) {
    return null;
  }

  const status = user.doctorApprovalStatus ?? null;
  if (status === "pending") return "pending";
  if (status === "rejected") return "rejected";
  if (status === "approved" && user.doctorProfileActive === false) {
    return "removed";
  }

  return null;
}

export function shouldShowDoctorVerification(user) {
  return getDoctorVerificationState(user) !== null;
}
