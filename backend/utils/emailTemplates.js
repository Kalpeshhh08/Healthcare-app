function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPasswordResetEmail({ name, email, resetLink, expiresMinutes = 15 }) {
  const displayName = String(name || "").trim() || "there";
  const safeName = escapeHtml(displayName);
  const safeEmail = escapeHtml(email || "");
  const safeLink = escapeHtml(resetLink);
  const minutes = Number.isFinite(Number(expiresMinutes)) ? Number(expiresMinutes) : 15;

  const subject = "Reset your Healthcare App password";

  const text = [
    `Hi ${displayName},`,
    "",
    `We received a request to reset the password for your Healthcare App account${email ? ` (${email})` : ""}.`,
    "",
    `Reset your password using the secure link below (valid for ${minutes} minutes):`,
    resetLink,
    "",
    "Didn't request a password reset? You can safely ignore this email — your password will remain unchanged.",
    "",
    "Healthcare App — Your health, in one place",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f7f5;font-family:'DM Sans','Segoe UI',Arial,sans-serif;color:#18332e;-webkit-font-smoothing:antialiased;">
    <span style="display:none!important;visibility:hidden;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">
      Use this secure link to reset your Healthcare App password. Valid for ${minutes} minutes.
    </span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f7f5;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #dce7e2;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(24,51,46,0.08);">
            <!-- Top Care Hub Banner -->
            <tr>
              <td style="background-color:#164b41;background-image:linear-gradient(120deg,#164b41 0%,#1c6555 100%);padding:30px 32px 28px;color:#ffffff;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:18px;">
                  <tr>
                    <td valign="middle" style="width:36px;height:36px;border-radius:10px;background-color:rgba(255,255,255,0.14);border:1px solid rgba(207,236,224,0.42);text-align:center;font-size:20px;font-weight:700;color:#d7eee4;line-height:36px;">
                      +
                    </td>
                    <td valign="middle" style="padding-left:11px;font-family:'Manrope','DM Sans','Segoe UI',Arial,sans-serif;font-size:17px;font-weight:800;color:#ffffff;letter-spacing:-0.01em;">
                      Healthcare App
                    </td>
                  </tr>
                </table>
                <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#a9d8c8;margin-bottom:8px;">
                  YOUR CARE HUB &bull; ACCOUNT SECURITY
                </div>
                <h1 style="margin:0;font-family:'Manrope','DM Sans','Segoe UI',Arial,sans-serif;font-size:24px;line-height:1.25;font-weight:800;color:#ffffff;">
                  Reset your password
                </h1>
              </td>
            </tr>

            <!-- Main Content -->
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 14px;font-size:16px;font-weight:700;color:#18332e;">
                  Hi ${safeName},
                </p>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#526762;">
                  We received a request to reset the password for your Healthcare App account${safeEmail ? ` (<strong style="color:#18332e;">${safeEmail}</strong>)` : ""}. Click the button below to choose a new password.
                </p>

                <!-- Primary CTA -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
                  <tr>
                    <td align="center" style="border-radius:10px;background-color:#176b5b;">
                      <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-family:'DM Sans','Segoe UI',Arial,sans-serif;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;background-color:#176b5b;">
                        Reset My Password &rarr;
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Expiry Badge -->
                <div style="display:inline-block;padding:7px 13px;border-radius:999px;background-color:#e8f4f0;border:1px solid #c1ded4;color:#105649;font-size:12px;font-weight:700;margin-bottom:24px;">
                  &#9201; This secure link expires in ${minutes} minutes
                </div>

                <!-- Warm Safety / Security Callout -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fbf5ee;border:1px solid #ead6bf;border-left:4px solid #d98a54;border-radius:8px;margin-bottom:22px;">
                  <tr>
                    <td style="padding:14px 16px;font-size:13px;line-height:1.6;color:#654d3a;">
                      <strong style="color:#4c382a;">Didn&rsquo;t request this change?</strong><br />
                      You can safely ignore this email. Your account stays protected and your password will not be changed unless you open the link above.
                    </td>
                  </tr>
                </table>

                <!-- Fallback Link -->
                <div style="padding:14px 16px;background-color:#f3f7f5;border:1px solid #dce7e2;border-radius:8px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#526762;">
                    Button not working? Copy and paste this link into your browser:
                  </p>
                  <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;color:#176b5b;">
                    <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="color:#176b5b;text-decoration:underline;">${safeLink}</a>
                  </p>
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:18px 32px 24px;border-top:1px solid #dce7e2;background-color:#fbfdfc;text-align:center;">
                <p style="margin:0 0 4px;font-family:'Manrope','DM Sans','Segoe UI',Arial,sans-serif;font-size:13px;font-weight:700;color:#18332e;">
                  Healthcare App
                </p>
                <p style="margin:0;font-size:12px;color:#778984;">
                  Your health, in one place &bull; Automated security message
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

module.exports = {
  buildPasswordResetEmail,
  escapeHtml,
};
