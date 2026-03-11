// src/main.tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Import your pages
import Login from "./pages/Login.tsx";
import UserLogin from "./pages/UserLogin.tsx";
import OtpVerify from "./pages/OtpVerify.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import SOSPage from "./pages/SOSPage.tsx";
import MeshCivilian from "./pages/MeshCivilian.tsx";
import MeshRelay from "./pages/MeshRelay.tsx";
import RescueCenter from "./pages/RescueCenter.tsx";
import RescueLocation from "./pages/RescueLocation.tsx";

// Render the app
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/otp-verify" element={<OtpVerify />} />
        <Route path="/user-login" element={<UserLogin />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/mesh-civilian" element={<MeshCivilian />} />
        <Route path="/mesh-relay" element={<MeshRelay />} />
        <Route path="/rescue-center" element={<RescueCenter />} />
        <Route path="/rescue-location" element={<RescueLocation />} />
        <Route path="/sos" element={<SOSPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);