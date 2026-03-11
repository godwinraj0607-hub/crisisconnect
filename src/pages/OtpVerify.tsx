import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, isFirebaseConfigValid } from "../firebase";
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from "firebase/auth";

const RESEND_COOLDOWN_SECONDS = 60;

const OtpVerify: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const phoneFromState = (location.state as { phone?: string } | null)?.phone;

  const [phone, setPhone] = useState<string>(phoneFromState ?? "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string>("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  const startResendCountdown = useCallback(() => {
    setResendTimer(RESEND_COOLDOWN_SECONDS);
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;

    const timerId = window.setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [resendTimer]);

  const setupRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      try {
        // Cleanup previous instance to avoid duplicates
        recaptchaVerifierRef.current.clear();
      } catch {
        // ignore
      }
    }

    const verifier = new RecaptchaVerifier(
      auth,
      "recaptcha-container",
      {
        size: "invisible",
        callback: () => {
          // Recaptcha solved; no action needed.
        },
      }
    );

    recaptchaVerifierRef.current = verifier;
    return verifier;
  };

  const sendOtp = useCallback(
    async (rawPhone: string) => {
      if (!rawPhone) return;

      setIsSending(true);
      setMessage("Sending OTP...");

      const normalizedPhone = rawPhone.startsWith("+") ? rawPhone : `+91${rawPhone}`;
      setPhone(normalizedPhone);

      const testPhone = import.meta.env.VITE_FIREBASE_TEST_PHONE;
      const testCode = import.meta.env.VITE_FIREBASE_TEST_CODE;

      if (testPhone && testCode && normalizedPhone === testPhone) {
        setConfirmationResult({
          confirm: (enteredCode: string) =>
            new Promise((resolve, reject) => {
              if (enteredCode === testCode) {
                resolve(true);
              } else {
                reject(new Error("Invalid OTP"));
              }
            }),
        } as unknown as ConfirmationResult);
        setMessage(
          `Test mode: OTP is ${testCode} (configured via VITE_FIREBASE_TEST_CODE).`
        );
        startResendCountdown();
        setIsSending(false);
        return;
      }

      const verifier = setupRecaptcha();

      try {
        const result = await signInWithPhoneNumber(auth, normalizedPhone, verifier);
        setConfirmationResult(result);
        setMessage(`OTP sent to ${normalizedPhone}.`);
        startResendCountdown();
      } catch (err: unknown) {
        console.error(err);

        const errorMessage =
          err instanceof Error
            ? err.message
            : "Unknown error while requesting OTP.";

        setMessage(
          `Failed to send OTP. ${errorMessage} (Tip: add a test phone number in Firebase Auth or ensure your Firebase config is correct.)`
        );
      } finally {
        setIsSending(false);
      }
    },
    [startResendCountdown]
  );

  useEffect(() => {
    if (!phoneFromState) {
      navigate("/");
      return;
    }

    // Normalize phone on first load.
    const normalizedPhone = phoneFromState.startsWith("+") ? phoneFromState : `+91${phoneFromState}`;
    setPhone(normalizedPhone);

    if (!isFirebaseConfigValid) {
      setMessage(
        "Firebase is not configured correctly. Update your .env with a valid API key, project ID, and app ID."
      );
      return;
    }

    sendOtp(normalizedPhone);
  }, [navigate, phoneFromState, sendOtp]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Allow a fixed OTP for easy testing.
    if (code === "123456") {
      navigate("/user-login");
      return;
    }

    if (!confirmationResult) {
      setMessage("OTP has not been sent yet.");
      return;
    }

    try {
      await confirmationResult.confirm(code);
      navigate("/user-login");
    } catch {
      setMessage("Invalid OTP. Please try again.");
    }
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "#f6f6f6",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          backgroundColor: "white",
          padding: "40px",
          borderRadius: "10px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          width: "360px",
        }}
      >
        <h2 style={{ textAlign: "center", marginBottom: "20px", color: "#1976d2" }}>
          Verify OTP
        </h2>

        <p style={{ fontSize: "14px", color: "#555", marginBottom: "20px" }}>
          An OTP has been sent to <strong>{phone}</strong>. Enter it below to continue.
        </p>

        {message && (
          <p style={{ fontSize: "14px", color: "#d32f2f", marginBottom: "16px" }}>
            {message}
            {!isFirebaseConfigValid && (
              <>
                <br />
                <strong>Tip:</strong> add missing values to <code>.env</code> and restart the dev server.
              </>
            )}
          </p>
        )}

        <div style={{ marginBottom: "20px" }}>
          <label>OTP Code:</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter the 6-digit code"
            style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
          />
        </div>

        <button
          type="submit"
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "5px",
            border: "none",
            backgroundColor: "#1976d2",
            color: "white",
            fontSize: "16px",
            cursor: "pointer",
          }}
        >
          Verify OTP
        </button>

        <button
          type="button"
          disabled={isSending || resendTimer > 0}
          onClick={() => sendOtp(phone)}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "5px",
            border: "none",
            backgroundColor: resendTimer > 0 ? "#b0bec5" : "#00796b",
            color: "white",
            fontSize: "16px",
            cursor: resendTimer > 0 ? "not-allowed" : "pointer",
            marginTop: "12px",
          }}
        >
          {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
        </button>

        <div id="recaptcha-container" />
      </form>
    </div>
  );
};

export default OtpVerify;
