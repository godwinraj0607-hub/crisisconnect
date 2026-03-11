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

export default function MeshRelay() {
  const navigate = useNavigate();
  const [location] = useState<LocationPayload | null>(() => readStoredLocation());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate("/rescue-center");
    }, 2800);

    return () => {
      window.clearTimeout(timer);
    };
  }, [navigate]);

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
        background: "linear-gradient(135deg, #0f2a44, #071522)",
        color: "white",
        textAlign: "center",
      }}
    >
      <h1>Mesh Relay Node</h1>
      <p style={{ fontSize: 22, margin: "8px 0" }}>SOS Received - Forwarding</p>
      <p style={{ opacity: 0.85, maxWidth: 520 }}>
        The relay node has received the SOS and is forwarding it to the Rescue Command
        Center. Stand by...
      </p>

      {location && (
        <p style={{ marginTop: 16, fontSize: 14, opacity: 0.8 }}>
          Relaying location: {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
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
            background: "#3ea6ff",
            animation: "pulse 1.2s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#3ea6ff",
            animation: "pulse 1.2s 0.4s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#3ea6ff",
            animation: "pulse 1.2s 0.8s infinite",
          }}
        />
      </div>

      <style>{`@keyframes pulse { 0% { opacity: 0.3; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0.3; transform: scale(0.9); } }`}</style>
    </div>
  );
}
