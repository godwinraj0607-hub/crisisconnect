import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { mockSendLocationOverMesh, sendLocationOverMesh, type Location } from "../utils/mesh";

const useMockMesh = true; // Set to false when you have a real mesh implementation.

export default function SOSPage() {
  const navigate = useNavigate();
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Ready to send live location.");
  const [lastSentAt, setLastSentAt] = useState<Date | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const send = async (location: Location) => {
    const sender = useMockMesh ? mockSendLocationOverMesh : sendLocationOverMesh;

    try {
      await sender(location);
      const now = new Date();
      setLastSentAt(now);
      setStatusMessage(`Location sent at ${now.toLocaleTimeString()}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setStatusMessage(`Send failed: ${message}`);
    }
  };

  const startLiveSOS = () => {
    if (!navigator.geolocation) {
      setStatusMessage("Geolocation is not supported in this browser.");
      return;
    }

    setIsSending(true);
    setStatusMessage("Starting live location routing...");

    const id = navigator.geolocation.watchPosition(
      async (pos) => {
        const location: Location = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };

        setStatusMessage("Sending location...");
        await send(location);
      },
      (err) => {
        setStatusMessage(`Location error: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );

    watchIdRef.current = id;
  };

  const stopLiveSOS = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setIsSending(false);
    setStatusMessage("Live sending stopped.");
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        padding: "0 20px",
        background: "linear-gradient(135deg, #0b3d91, #001122)",
        color: "white",
        textAlign: "center",
      }}
    >
      <h1>Emergency SOS Live Tracker</h1>
      <p style={{ maxWidth: 480, fontSize: 16 }}>
        When active, your current location will be sent continuously (heartbeat mode) to nearby devices and/or the mesh network.
        A confirmation message appears each time a location is successfully sent.
      </p>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          type="button"
          onClick={isSending ? stopLiveSOS : startLiveSOS}
          style={{
            padding: "14px 24px",
            fontSize: "1rem",
            borderRadius: 10,
            border: "none",
            cursor: "pointer",
            backgroundColor: isSending ? "#f57c00" : "#d32f2f",
            color: "white",
            minWidth: 175,
          }}
        >
          {isSending ? "Stop SOS" : "Start SOS"}
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          style={{
            padding: "14px 24px",
            fontSize: "1rem",
            borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.35)",
            backgroundColor: "transparent",
            color: "white",
            cursor: "pointer",
            minWidth: 175,
          }}
        >
          Back to Dashboard
        </button>
      </div>

      <div style={{ marginTop: 20, maxWidth: 480 }}>
        <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>Status:</p>
        <div style={{ marginTop: 8, padding: 14, borderRadius: 12, background: "rgba(255,255,255,0.08)", minHeight: 56 }}>
          {statusMessage}
        </div>
        {lastSentAt && (
          <p style={{ marginTop: 12, fontSize: 12, opacity: 0.7 }}>
            Last sent at {lastSentAt.toLocaleTimeString()}.
          </p>
        )}
      </div>
    </div>
  );
}
