const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
require("dotenv").config({ path: path.join(__dirname, ".env") });

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET must be configured before starting the backend");
}

const { connectToMongoDB } = require("./connect");
const { checkAuth } = require("./middlewares/auth");
const userRoute = require("./routes/user");
const messageRoute = require("./routes/message");
const doctorRoute = require("./routes/doctor");
const appointmentRoute = require("./routes/appointment");
const prescriptionRoute = require("./routes/prescription");
const adminRoute = require("./routes/admin");

const app = express();
const PORT = 8001;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(helmet());
app.use(mongoSanitize());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/user", userRoute);
app.use("/message", messageRoute);
app.use("/doctor", doctorRoute);
app.use("/appointment", appointmentRoute);
app.use("/prescription", prescriptionRoute);
app.use("/admin", adminRoute);

async function startServer() {
  try {
    await connectToMongoDB();
    console.log("MongoDB connected successfully");
    app.listen(PORT, () => console.log(`Server Started at PORT:${PORT}`));
  } catch (err) {
    const message =
      typeof err?.message === "string"
        ? err.message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'`]+/gi, "[REDACTED_MONGODB_URI]")
        : "Unknown error";
    console.error("Backend startup failed: MongoDB connection could not be established.", {
      name: typeof err?.name === "string" ? err.name : "Error",
      code: typeof err?.code === "string" || typeof err?.code === "number" ? err.code : undefined,
      message,
    });
    process.exitCode = 1;
  }
}

startServer();