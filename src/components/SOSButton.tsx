import { useState } from "react";
import type { Location } from "../utils/mesh";
import { sendLocationOverMesh } from "../utils/mesh";

export type SOSButtonProps = {
  /**
   * Optional override for the send implementation.
   * Pass `mockSendLocationOverMesh` in tests if you want deterministic behavior.
   */
  sendLocation?: (location: Location) => Promise<void>;
};

export default function SOSButton({ sendLocation = sendLocationOverMesh }: SOSButtonProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "success">("idle");

  const handleClick = async () => {
    setStatus("sending");

    if (!navigator.geolocation) {
      alert("Geolocation is not supported in this browser.");
      setStatus("idle");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const location: Location = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };

        try {
          await sendLocation(location);
          setStatus("success");
          setTimeout(() => setStatus("idle"), 2000);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          alert(`Failed to send SOS: ${message}`);
          setStatus("idle");
        }
      },
      (error) => {
        alert(`Unable to get location: ${error.message}`);
        setStatus("idle");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={status === "sending"}
      style={{
        backgroundColor: "#d32f2f",
        border: "none",
        color: "white",
        borderRadius: 12,
        padding: "18px 28px",
        fontSize: "1.2rem",
        fontWeight: 700,
        cursor: status === "sending" ? "not-allowed" : "pointer",
        width: "100%",
        maxWidth: 380,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}
    >
      {status === "sending" ? (
        <>
          <span className="sos-spinner" />
          Sending...
        </>
      ) : status === "success" ? (
        "Sent"
      ) : (
        "SOS"
      )}

      <style>{`
        .sos-spinner {
          width: 18px;
          height: 18px;
          border: 3px solid rgba(255, 255, 255, 0.35);
          border-top-color: rgba(255, 255, 255, 0.95);
          border-radius: 50%;
          animation: sos-spin 0.9s linear infinite;
        }

        @keyframes sos-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </button>
  );
}
