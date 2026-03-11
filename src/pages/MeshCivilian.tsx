import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type LocationPayload = {
  latitude: number;
  longitude: number;
  accuracy?: number;
};

function readStoredLocation(): LocationPayload | null {
  try {
    const raw = sessionStorage.getItem("sosLocation");
    if (!raw) return null;
    return JSON.parse(raw) as LocationPayload;
  } catch {
    return null;
  }
}

function storeLocation(location: LocationPayload) {
  sessionStorage.setItem("sosLocation", JSON.stringify(location));
}

export default function MeshCivilian() {
  const navigate = useNavigate();
  const [location, setLocation] = useState<LocationPayload | null>(() => readStoredLocation());

  useEffect(() => {
    if (!location && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const loc: LocationPayload = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        storeLocation(loc);
        setLocation(loc);
      });
    }
  }, [location]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate("/mesh-relay");
    }, 3000);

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
        background: "linear-gradient(135deg, #1b1f3a, #0d1a26)",
        color: "white",
        textAlign: "center",
      }}
    >
      <h1>Civilian Device</h1>
      <p style={{ fontSize: 22, margin: "8px 0" }}>🚨 SOS</p>
      <p style={{ opacity: 0.85 }}>Waiting...</p>

      {location && (
        <p style={{ marginTop: 16, fontSize: 14, opacity: 0.8 }}>
          Location: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
        </p>
      )}

      <p style={{ marginTop: 24, fontSize: 14, opacity: 0.7 }}>
        Sending the alert to the mesh network...
      </p>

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
            background: "#33dd44",
            animation: "pulse 1.2s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#33dd44",
            animation: "pulse 1.2s 0.4s infinite",
          }}
        />
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            background: "#33dd44",
            animation: "pulse 1.2s 0.8s infinite",
          }}
        />
      </div>

      <style>{`@keyframes pulse { 0% { opacity: 0.3; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1.1); } 100% { opacity: 0.3; transform: scale(0.9); } }`}</style>
    </div>
  );
}
