const express = require("express");
const session = require("express-session");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(
  session({
    secret: "crisisconnect-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
  })
);

const VALID_USERNAME = "Godwin0607";
const VALID_PASSWORD = "godwin*08";

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: "Username and password are required." });
  }

  if (username !== VALID_USERNAME || password !== VALID_PASSWORD) {
    return res.status(401).json({ success: false, message: "Invalid username or password." });
  }

  req.session.authenticated = true;
  return res.json({ success: true, message: "Login successful." });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: "Failed to log out." });
    }

    res.clearCookie("connect.sid");
    return res.json({ success: true, message: "Logged out successfully." });
  });
});

const otpStore = new Map();

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getPhoneFromAadhar(aadhar) {
  if (!/^[0-9]{12}$/.test(aadhar)) return null;
  return "9" + aadhar.slice(-9);
}

app.post("/api/otp/send", (req, res) => {
  const { aadhar } = req.body;
  if (!aadhar) {
    return res.status(400).json({ success: false, message: "Aadhar is required." });
  }

  const phone = getPhoneFromAadhar(aadhar);
  if (!phone) {
    return res.status(400).json({ success: false, message: "Aadhar must be 12 digits." });
  }

  const otp = generateOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

  otpStore.set(aadhar, { otp, expiresAt });

  return res.json({
    success: true,
    message: `OTP sent to ${phone} (mocked).`,
    otp, // For demo/testing only. Remove in production.
  });
});

app.post("/api/otp/verify", (req, res) => {
  const { aadhar, otp } = req.body;
  if (!aadhar || !otp) {
    return res.status(400).json({ success: false, message: "Aadhar and OTP are required." });
  }

  const record = otpStore.get(aadhar);
  if (!record) {
    return res.status(400).json({ success: false, message: "No OTP was generated for this Aadhar." });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(aadhar);
    return res.status(400).json({ success: false, message: "OTP has expired." });
  }

  if (record.otp !== otp) {
    return res.status(401).json({ success: false, message: "Invalid OTP." });
  }

  otpStore.delete(aadhar);
  req.session.authenticated = true;
  return res.json({ success: true, message: "OTP verified. Logged in." });
});

app.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
