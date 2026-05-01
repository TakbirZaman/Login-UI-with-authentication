const express      = require("express");
const cors         = require("cors");
const helmet       = require("helmet");
const rateLimit    = require("express-rate-limit");
const bcrypt       = require("bcryptjs");
const jwt          = require("jsonwebtoken");
const { Pool }     = require("pg");
const Joi          = require("joi");
require("dotenv").config();

/* ── DB Pool ─────────────────────────────────────────────────────────── */
const pool = new Pool({
  host:     process.env.DB_HOST     || "localhost",
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || "neuralvault",
  user:     process.env.DB_USER     || "postgres",
  password: process.env.DB_PASS     || "",
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});

pool.on("error", (err) => console.error("PG pool error:", err));

/* ── App Setup ───────────────────────────────────────────────────────── */
const app = express();
app.use(express.json());
app.use(helmet());
app.use(cors({
  origin:  process.env.CLIENT_URL || "http://localhost:5173",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

/* ── Rate Limiters ───────────────────────────────────────────────────── */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests — please try again later." },
});

/* ── Validation Schemas ──────────────────────────────────────────────── */
const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email:    Joi.string().email().max(100).required(),
  password: Joi.string().min(8).max(72).required(),
});

const loginSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(1).max(72).required(),
});

/* ── Helpers ─────────────────────────────────────────────────────────── */
const JWT_SECRET  = process.env.JWT_SECRET  || "CHANGE_ME_IN_PRODUCTION";
const JWT_REFRESH = process.env.JWT_REFRESH || "CHANGE_REFRESH_SECRET";

const signAccess  = (payload) =>
  jwt.sign(payload, JWT_SECRET,  { expiresIn: "15m",  algorithm: "HS256" });
const signRefresh = (payload) =>
  jwt.sign(payload, JWT_REFRESH, { expiresIn: "7d",   algorithm: "HS256" });

const respond = (res, status, body) => res.status(status).json(body);

const validateRequest = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const messages = error.details.map((d) => d.message);
    return respond(res, 422, { error: "Validation failed", details: messages });
  }
  req.validated = value;
  next();
};

/* ── Middleware: verify JWT ──────────────────────────────────────────── */
const authenticate = (req, res, next) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return respond(res, 401, { error: "No token provided" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    const msg = e.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
    respond(res, 401, { error: msg });
  }
};

/* ── Routes ──────────────────────────────────────────────────────────── */

/* Health */
app.get("/api/health", (req, res) =>
  respond(res, 200, { status: "ok", ts: new Date().toISOString() })
);

/* Register */
app.post("/api/auth/register", authLimiter, validateRequest(registerSchema), async (req, res) => {
  const { username, email, password } = req.validated;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const clash = await client.query(
      "SELECT id FROM users WHERE username=$1 OR email=$2 LIMIT 1",
      [username.toLowerCase(), email.toLowerCase()]
    );
    if (clash.rows.length) {
      await client.query("ROLLBACK");
      return respond(res, 409, { error: "Username or email already registered" });
    }

    const hash = await bcrypt.hash(password, 12);
    const { rows } = await client.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username.toLowerCase(), email.toLowerCase(), hash]
    );
    const user = rows[0];

    await client.query(
      "INSERT INTO audit_log (user_id, action, ip) VALUES ($1, $2, $3)",
      [user.id, "register", req.ip]
    );

    await client.query("COMMIT");

    const payload = { sub: user.id, username: user.username };
    return respond(res, 201, {
      message: "Identity created successfully",
      accessToken:  signAccess(payload),
      refreshToken: signRefresh(payload),
      user: { id: user.id, username: user.username, email: user.email, createdAt: user.created_at },
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Register error:", err);
    return respond(res, 500, { error: "Internal server error" });
  } finally {
    client.release();
  }
});

/* Login */
app.post("/api/auth/login", authLimiter, validateRequest(loginSchema), async (req, res) => {
  const { username, password } = req.validated;
  try {
    const { rows } = await pool.query(
      `SELECT id, username, email, password_hash, is_locked, login_attempts
       FROM users WHERE username=$1 LIMIT 1`,
      [username.toLowerCase()]
    );

    if (!rows.length) {
      await bcrypt.compare(password, "$2b$12$invalidhashpaddingtoconstanttime");
      return respond(res, 401, { error: "Invalid credentials" });
    }

    const user = rows[0];
    if (user.is_locked)
      return respond(res, 403, { error: "Account locked — contact support" });

    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      await pool.query(
        `UPDATE users SET login_attempts = login_attempts + 1,
         is_locked = (login_attempts + 1 >= 10) WHERE id = $1`,
        [user.id]
      );
      return respond(res, 401, { error: "Invalid credentials" });
    }

    await pool.query(
      "UPDATE users SET login_attempts=0, last_login=NOW() WHERE id=$1",
      [user.id]
    );
    await pool.query(
      "INSERT INTO audit_log (user_id, action, ip) VALUES ($1, $2, $3)",
      [user.id, "login", req.ip]
    );

    const payload = { sub: user.id, username: user.username };
    return respond(res, 200, {
      message: "Authentication successful",
      accessToken:  signAccess(payload),
      refreshToken: signRefresh(payload),
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err);
    return respond(res, 500, { error: "Internal server error" });
  }
});

/* Refresh Token */
app.post("/api/auth/refresh", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return respond(res, 400, { error: "Refresh token required" });
  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH);
    const { rows } = await pool.query(
      "SELECT id, username, is_locked FROM users WHERE id=$1",
      [decoded.sub]
    );
    if (!rows.length || rows[0].is_locked)
      return respond(res, 401, { error: "User not found or locked" });

    const payload = { sub: rows[0].id, username: rows[0].username };
    return respond(res, 200, {
      accessToken: signAccess(payload),
    });
  } catch {
    return respond(res, 401, { error: "Invalid or expired refresh token" });
  }
});

/* Protected: get own profile */
app.get("/api/me", authenticate, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT id, username, email, created_at, last_login FROM users WHERE id=$1",
    [req.user.sub]
  );
  if (!rows.length) return respond(res, 404, { error: "User not found" });
  return respond(res, 200, { user: rows[0] });
});

/* ── 404 handler ─────────────────────────────────────────────────────── */
app.use((req, res) =>
  respond(res, 404, { error: `Route ${req.method} ${req.path} not found` })
);

/* ── Global error handler ────────────────────────────────────────────── */
app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err);
  respond(res, 500, { error: "Internal server error" });
});

/* ── Start ───────────────────────────────────────────────────────────── */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`NeuralVault API running → http://localhost:${PORT}`)
);
