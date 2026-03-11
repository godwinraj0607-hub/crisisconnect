import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type LocationPayload = {
  latitude: number;
  longitude: number;
};

function readStoredLocation(): LocationPayload | null {
  try {
    const raw = sessionStorage.getItem("sosLocation");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocationPayload;
    return parsed;
  } catch {
    return null;
  }
}

export default function RescueCenter() {
  const navigate = useNavigate();
  const [location] = useState<LocationPayload | null>(() => readStoredLocation());

  useEffect(() => {
    // Mark SOS as dispatched so SOS page can show a proper message
    sessionStorage.setItem("sosFinalMessage", "Help is on the way.");

    // Open a new tab showing the live rescue location (if available)
    if (location) {
      window.open("/rescue-location", "_blank");
    }

    const timer = window.setTimeout(() => {
      navigate("/sos");
    }, 2600);

    return () => {
      window.clearTimeout(timer);
    };
  }, [location, navigate]);

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: "linear-gradient(135deg, #2d1b2b, #0b0f18)",
        color: "white",
        textAlign: "center",
      }}
    >
      <h1>Rescue Command Center</h1>
      <p style={{ fontSize: 22, margin: "8px 0" }}>Emergency alert is received</p>
      <p style={{ opacity: 0.85, maxWidth: 520 }}>
        The command center has received the SOS message and is dispatching a rescue team.
      </p>

      {location && (
        <p style={{ marginTop: 16, fontSize: 14, opacity: 0.8 }}>
          Dispatching to: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
        </p>
      )}

      <div
        style={{
          marginTop: 30,
          display: "flex",
          gap: 10,
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#ff4444",
            animation: "pulse 1.2s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#ff4444",
            animation: "pulse 1.2s 0.4s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#ff4444",
            animation: "pulse 1.2s 0.8s infinite",
          }}
        />
      </div>

      <style>{`@keyframes pulse { 0% { opacity: 0.3; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0.3; transform: scale(0.9); } }`}</style>
    </div>
  );
}
