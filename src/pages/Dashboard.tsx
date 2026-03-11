import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Circle, Popup, Marker, Polygon, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { isFirebaseConfigValid } from "../firebase";

// User location marker
const userIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/64/64113.png",
  iconSize: [30, 30],
});

// War-time safety zones (India) — each zone is non-overlapping and covers a broad region.
// Adjust the polygons to improve geographic continuity and keep them clean and separated.

type LatLng = [number, number];

type ZoneType = "safe" | "monitoring" | "danger" | "conflict";

type Zone = {
  id: string;
  name: string;
  type: ZoneType;
  polygon: LatLng[];
  color: string;
};

const zones: Zone[] = [
  {
    id: "conflict-north",
    name: "Conflict Zone (Northern Border)",
    type: "conflict",
    polygon: [
      [35.5, 72.0],
      [35.5, 79.0],
      [31.2, 79.0],
      [31.2, 72.0],
    ],
    color: "#b71c1c",
  },
  {
    id: "danger-west",
    name: "Danger Zone (Western Frontier)",
    type: "danger",
    polygon: [
      [31.0, 68.0],
      [31.0, 73.0],
      [27.0, 73.0],
      [27.0, 68.0],
    ],
    color: "#e65100",
  },
  {
    id: "monitor-central",
    name: "Monitoring Zone (Central India)",
    type: "monitoring",
    polygon: [
      [27.0, 73.5],
      [27.0, 86.0],
      [20.0, 86.0],
      [20.0, 73.5],
    ],
    color: "#f9a825",
  },
  {
    id: "safe-south",
    name: "Safe Zone (Southern / Eastern India)",
    type: "safe",
    polygon: [
      [20.0, 74.5],
      [20.0, 90.0],
      [8.0, 90.0],
      [8.0, 74.5],
    ],
    color: "#1b5e20",
  },
];

function getCentroid(polygon: Array<[number, number]>) {
  const [sumLat, sumLng] = polygon.reduce(
    ([latAcc, lngAcc], [lat, lng]) => [latAcc + lat, lngAcc + lng],
    [0, 0]
  );
  return [sumLat / polygon.length, sumLng / polygon.length] as [number, number];
}

function haversineDistance(a: [number, number], b: [number, number]) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const [lat1, lon1] = a;
  const [lat2, lon2] = b;
  const R = 6371e3; // meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const c =
    2 *
    Math.atan2(
      Math.sqrt(sinDLat * sinDLat + Math.cos(phi1) * Math.cos(phi2) * sinDLon * sinDLon),
      Math.sqrt(1 - (sinDLat * sinDLat + Math.cos(phi1) * Math.cos(phi2) * sinDLon * sinDLon))
    );
  return R * c;
}

function pointInPolygon(point: LatLng, polygon: LatLng[]) {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + Number.EPSILON) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

function closestPointOnSegment(point: LatLng, a: LatLng, b: LatLng): LatLng {
  const [x, y] = point;
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx === 0 && dy === 0) return a;

  const t = ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy);
  if (t <= 0) return a;
  if (t >= 1) return b;
  return [x1 + t * dx, y1 + t * dy];
}

function closestPointOnPolygon(point: LatLng, polygon: LatLng[]) {
  let bestPoint = polygon[0];
  let bestDist = Infinity;

  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const candidate = closestPointOnSegment(point, a, b);
    const dist = haversineDistance(point, candidate);
    if (dist < bestDist) {
      bestDist = dist;
      bestPoint = candidate;
    }
  }

  return bestPoint;
}

function MapAutoCenter({ position }: { position: [number, number] | null }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 15, { animate: true });
    }
  }, [map, position]);

  return null;
}

function Dashboard() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const cities: Array<{ name: string; coord: [number, number] }> = [
    { name: "New Delhi", coord: [28.6139, 77.2090] },
    { name: "Mumbai", coord: [19.0760, 72.8777] },
    { name: "Kolkata", coord: [22.5726, 88.3639] },
    { name: "Chennai", coord: [13.0827, 80.2707] },
    { name: "Bengaluru", coord: [12.9716, 77.5946] },
  ];

  const safeZones = useMemo(() => zones.filter((zone) => zone.type === "safe"), []);

  const cityIcon = new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/252/252025.png",
    iconSize: [22, 22],
  });
  const nearestSafeZone = useMemo(() => {
    if (!userLocation) return null;
    let best: typeof zones[number] | null = null;
    let bestDistance = Infinity;
    for (const zone of safeZones) {
      const center = getCentroid(zone.polygon);
      const d = haversineDistance(userLocation, center);
      if (d < bestDistance) {
        bestDistance = d;
        best = zone;
      }
    }
    return best;
  }, [userLocation, safeZones]);

  const selectedZone = useMemo(() => {
    if (!selectedZoneId) return null;
    return zones.find((z) => z.id === selectedZoneId) ?? null;
  }, [selectedZoneId]);

  const dangerZoneContainingUser = useMemo(() => {
    if (!userLocation) return null;
    return (
      zones.find(
        (z) =>
          (z.type === "danger" || z.type === "conflict") &&
          pointInPolygon(userLocation, z.polygon)
      ) ?? null
    );
  }, [userLocation]);

  const routePath = useMemo(() => {
    if (!userLocation) return null;
    const destination = selectedZone
      ? getCentroid(selectedZone.polygon)
      : nearestSafeZone
      ? getCentroid(nearestSafeZone.polygon)
      : null;
    if (!destination) return null;

    const exitPoint = dangerZoneContainingUser
      ? closestPointOnPolygon(userLocation, dangerZoneContainingUser.polygon)
      : null;

    if (exitPoint) {
      return [userLocation, exitPoint, destination] as [number, number][];
    }

    return [userLocation, destination] as [number, number][];
  }, [userLocation, nearestSafeZone, selectedZone, dangerZoneContainingUser]);

  const goToNearestSafeZone = () => {
    if (nearestSafeZone) {
      setSelectedZoneId(nearestSafeZone.id);
    }
  };

  useEffect(() => {
    if (!navigator.geolocation) return;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setAccuracy(pos.coords.accuracy);
      },
      (err) => {
        // silently ignore errors, user can still see map
        console.warn("Geolocation error:", err.message);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    watchIdRef.current = id;

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const navigate = useNavigate();

  const startSOSFlow = () => {
    if (userLocation) {
      sessionStorage.setItem(
        "sosLocation",
        JSON.stringify({ latitude: userLocation[0], longitude: userLocation[1] })
      );
      sessionStorage.removeItem("sosFinalMessage");
      navigate("/mesh-civilian");
      return;
    }

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const loc = [pos.coords.latitude, pos.coords.longitude] as [number, number];
        setUserLocation(loc);
        sessionStorage.setItem(
          "sosLocation",
          JSON.stringify({ latitude: loc[0], longitude: loc[1] })
        );
        sessionStorage.removeItem("sosFinalMessage");
        navigate("/mesh-civilian");
      });
    }
  };

  return (
    <div style={{ height: "100vh", width: "100%", position: "relative" }}>
      <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", color: "white", zIndex: 1000, textAlign: "center" }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>CrisisConnect Dashboard</h1>
        <div style={{ marginTop: 4, fontSize: 12, opacity: 0.85 }}>
          Firebase config {isFirebaseConfigValid ? "looks good" : "is missing/invalid"}.
        </div>
      </div>

      <button
        onClick={startSOSFlow}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          padding: "10px 20px",
          fontSize: "16px",
          borderRadius: "5px",
          cursor: "pointer",
          backgroundColor: "#d32f2f",
          color: "white",
          zIndex: 1000,
        }}
      >
        SOS
      </button>

      <button
        onClick={async () => {
          await fetch("/api/logout", { method: "POST", credentials: "include" });
          navigate("/");
        }}
        style={{
          position: "absolute",
          top: 10,
          right: 190,
          padding: "10px 20px",
          fontSize: "16px",
          borderRadius: "5px",
          cursor: "pointer",
          backgroundColor: "#333",
          color: "white",
          zIndex: 1000,
        }}
      >
        Logout
      </button>

      <div
        style={{
          position: "absolute",
          top: 70,
          right: 10,
          zIndex: 1000,
          maxWidth: 320,
          padding: 12,
          background: "rgba(0,0,0,0.55)",
          borderRadius: 12,
          color: "white",
          fontSize: 14,
          lineHeight: 1.4,
        }}
      >
        <strong>Zones</strong>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 14, height: 14, background: "#1b5e20", borderRadius: 4 }} /> Safe Zone
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 14, height: 14, background: "#f9a825", borderRadius: 4 }} /> Monitoring Zone
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 14, height: 14, background: "#e65100", borderRadius: 4 }} /> Danger Zone
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 14, height: 14, background: "#b71c1c", borderRadius: 4 }} /> Conflict Zone
          </span>
        </div>

        {nearestSafeZone && (
          <div style={{ marginTop: 10 }}>
            <div><strong>Nearest safe zone:</strong> {nearestSafeZone.name}</div>
            <div>
              Distance: {Math.round(haversineDistance(userLocation ?? [0, 0], getCentroid(nearestSafeZone.polygon)))} m
            </div>
          </div>
        )}

        <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={goToNearestSafeZone}
            disabled={!nearestSafeZone}
            style={{
              flex: 1,
              padding: "8px 10px",
              borderRadius: 8,
              border: "none",
              backgroundColor: "#1976d2",
              color: "white",
              cursor: nearestSafeZone ? "pointer" : "not-allowed",
            }}
          >
            Route to safe zone
          </button>
          {selectedZone && (
            <button
              onClick={() => setSelectedZoneId(null)}
              style={{
                flex: 1,
                padding: "8px 10px",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#616161",
                color: "white",
                cursor: "pointer",
              }}
            >
              Clear route
            </button>
          )}
        </div>
      </div>

      <MapContainer
        center={userLocation ?? [22.0, 80.0]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />

        {zones.map((zone) => (
          <Polygon
            key={zone.id}
            positions={zone.polygon}
            pathOptions={{
              color: zone.color,
              fillColor: zone.color,
              fillOpacity:
                zone.type === "safe"
                  ? 0.18
                  : zone.type === "monitoring"
                  ? 0.18
                  : zone.type === "danger"
                  ? 0.25
                  : 0.32,
              weight: 2,
            }}
          >
            <Popup>
              <strong>{zone.name}</strong>
              <div>
                Type: {zone.type === "safe" ? "Safe" : zone.type === "monitoring" ? "Monitoring" : zone.type === "danger" ? "Danger" : "Conflict"}
              </div>
              {zone.type === "safe" && (
                <button
                  onClick={() => setSelectedZoneId(zone.id)}
                  style={{
                    marginTop: 6,
                    padding: "6px 10px",
                    borderRadius: 6,
                    border: "none",
                    background: "rgba(0,0,0,0.55)",
                    color: "white",
                    cursor: "pointer",
                  }}
                >
                  Route here
                </button>
              )}
            </Popup>
          </Polygon>
        ))}

        {cities.map((city) => (
          <Marker key={city.name} position={city.coord} icon={cityIcon}>
            <Popup>
              <strong>{city.name}</strong>
            </Popup>
          </Marker>
        ))}

        {userLocation && (
          <>
            <MapAutoCenter position={userLocation} />
            <Marker position={userLocation} icon={userIcon}>
              <Popup>Your live location</Popup>
            </Marker>
            {accuracy !== null && (
              <Circle
                center={userLocation}
                radius={accuracy}
                pathOptions={{ color: "#2196f3", fillColor: "#2196f3", fillOpacity: 0.2, weight: 2 }}
              />
            )}
          </>
        )}

        {routePath && (
          <Polyline
            positions={routePath}
            pathOptions={{
              color: "#ffca28",
              weight: 6,
              dashArray: "12 8",
              opacity: 0.9,
            }}
          />
        )}

        {selectedZone && (
          <Marker position={getCentroid(selectedZone.polygon)}>
            <Popup>
              <strong>Route target</strong>
              <div>{selectedZone.name}</div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}

export default Dashboard;