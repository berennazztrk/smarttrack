const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const compression = require("compression");
const hpp = require("hpp");
const path = require("path");
require("dotenv").config();

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  }),
);

app.disable("x-powered-by");

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:8080",
      "http://localhost:3002",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    maxAge: 86400,
  }),
);

const generalLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    error: "Too many requests. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS",
});

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: "Too many login attempts. Please wait 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(hpp());
app.use(compression({ level: 6, threshold: 1024 }));
app.use(morgan("[:date[iso]] :method :url :status - :response-time ms"));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(generalLimit);

const decisionsRouter = require("./routes/decisions");
const authRouter = require("./routes/auth");

app.use("/api/auth", authLimit, authRouter);
app.use("/api/decisions", decisionsRouter);

const buildPath = path.join(__dirname, "../frontend/build");
app.use(express.static(buildPath));

app.use((req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(buildPath, "index.html"));
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  console.error(`[ERROR] ${new Date().toISOString()} — ${err.message}`);
  res.status(status).json({
    success: false,
    error: status === 500 ? "An unexpected error occurred." : err.message,
  });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`[${new Date().toISOString()}] Server running on port ${PORT}`);
  console.log(
    `[${new Date().toISOString()}] Security: Helmet, Rate Limiting, HPP, Compression active`,
  );
  console.log(`[${new Date().toISOString()}] Frontend: Serving React build`);
});
