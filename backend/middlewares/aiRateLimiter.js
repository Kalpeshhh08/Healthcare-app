const fs = require("fs");
const rateLimit = require("express-rate-limit");

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    if (req.path !== "/send") return false;

    const body = req.body ?? {};
    const wantsMedicineCard =
      body.type === "medicine" ||
      body.medicine !== undefined ||
      body.medicines !== undefined;

    return (
      Boolean(body.doctorId) ||
      body.type === "appointment" ||
      body.appointmentId !== undefined ||
      wantsMedicineCard ||
      typeof body.text !== "string" ||
      !body.text.trim()
    );
  },
  handler: (req, res, _next, options) => {
    if (req.file?.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("AI rate-limit upload cleanup failed:", err.message);
      });
    }
    if (req.file?.buffer) req.file.buffer = null;

    return res.status(options.statusCode).json({
      error: "AI request limit reached. Please try again in 15 minutes.",
    });
  },
});

module.exports = aiRateLimiter;
