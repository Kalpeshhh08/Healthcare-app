const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPasswordResetEmail, escapeHtml } = require("../utils/emailTemplates");

test("buildPasswordResetEmail formats branded HTML and plain text with escaped fields", () => {
  const result = buildPasswordResetEmail({
    name: 'Raju <script>alert("x")</script>',
    email: "raju@example.com",
    resetLink: "https://app.example.com/reset-password/abc123",
    expiresMinutes: 15,
  });

  assert.equal(result.subject, "Reset your Healthcare App password");
  assert.match(result.html, /Healthcare App/);
  assert.match(result.html, /#176b5b/);
  assert.match(result.html, /Reset My Password/);
  assert.match(result.html, /https:\/\/app\.example\.com\/reset-password\/abc123/);
  assert.match(result.html, /15 minutes/);
  assert.ok(!result.html.includes("<script>"));
  assert.ok(result.html.includes(escapeHtml('Raju <script>alert("x")</script>')));
  assert.match(result.text, /Hi Raju/);
  assert.match(result.text, /https:\/\/app\.example\.com\/reset-password\/abc123/);
});
