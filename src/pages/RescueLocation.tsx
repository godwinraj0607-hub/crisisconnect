import { useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
  iconSize: [28, 28],
});

type LocationPayload = {
  latitude: number;
  longitude: number;
};

function readLocation(): LocationPayload | null {
  try {
    const raw = sessionStorage.getItem("sosLocation");
    if (!raw) return null;
    return JSON.parse(raw) as LocationPayload;
  } catch {
    return null;
  }
}

export default function RescueLocation() {
  const [location] = useState<LocationPayload | null>(() => readLocation());

  const center = useMemo(() => {
    return location ? [location.latitude, location.longitude] : [20, 78];
  }, [location]);

  return (
    <div
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        background: "linear-gradient(135deg, #0f2a44, #071522)",
        color: "white",
        textAlign: "center",
      }}
    >
      <h1>Rescue Location</h1>
      <p style={{ maxWidth: 520, opacity: 0.8 }}>
        This tab shows the latest live location that was sent to the rescue center.
      </p>

      {!location ? (
        <p style={{ marginTop: 20, opacity: 0.8 }}>
          No live location found. Please trigger SOS from the dashboard again.
        </p>
      ) : (
        <div style={{ width: "100%", maxWidth: 800, height: 420, marginTop: 16 }}>
          <MapContainer center={center as [number, number]} zoom={14} style={{ height: "100%", width: "100%" }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
            <Marker position={center as [number, number]} icon={markerIcon}>
              <Popup>Rescue target location</Popup>
            </Marker>
            <Circle center={center as [number, number]} radius={50} pathOptions={{ color: "#ff5252", fillColor: "#ff5252", fillOpacity: 0.2 }} />
          </MapContainer>
        </div>
      )}

      <p style={{ marginTop: 16, fontSize: 14, opacity: 0.75 }}>
        Close this tab after confirming or keep it open for reference.
      </p>
    </div>
  );
}
