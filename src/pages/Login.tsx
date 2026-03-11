import { useState } from "react";
import { useNavigate } from "react-router-dom";

type LoginProps = {
  onLogin?: () => void;
};

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    aadhar: "",
  });

  const [errors, setErrors] = useState({
    name: "",
    phone: "",
    email: "",
    aadhar: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Validation function
  const validate = () => {
    const tempErrors = { name: "", phone: "", email: "", aadhar: "" };
    let isValid = true;

    if (!/^[A-Za-z\s]+$/.test(form.name)) {
      tempErrors.name = "Name must contain only alphabets";
      isValid = false;
    }

    if (!/^\d{10}$/.test(form.phone)) {
      tempErrors.phone = "Phone number must be 10 digits";
      isValid = false;
    }

    if (!/^[A-Za-z0-9._%+-]+@gmail\.com$/.test(form.email)) {
      tempErrors.email = "Email must end with @gmail.com";
      isValid = false;
    }

    if (!/^\d{12}$/.test(form.aadhar)) {
      tempErrors.aadhar = "Aadhar number must be 12 digits";
      isValid = false;
    }

    setErrors(tempErrors);
    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      // After validating the details, send an OTP and move to the OTP verification step.
      navigate("/otp-verify", { state: { phone: form.phone } });
      onLogin?.();
    } else {
      alert("Please correct the errors in the form ❌");
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#e0f7fa" }}>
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
        <h2 style={{ textAlign: "center", marginBottom: "30px", color: "#00796b" }}>Login</h2>

        {/* Name */}
        <div style={{ marginBottom: "20px" }}>
          <label>Name:</label>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter your name"
            style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
          />
          {errors.name && <p style={{ color: "red", fontSize: "12px" }}>{errors.name}</p>}
        </div>

        {/* Phone */}
        <div style={{ marginBottom: "20px" }}>
          <label>Phone Number:</label>
          <input
            type="text"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="10-digit phone number"
            style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
          />
          {errors.phone && <p style={{ color: "red", fontSize: "12px" }}>{errors.phone}</p>}
        </div>

        {/* Email */}
        <div style={{ marginBottom: "20px" }}>
          <label>Email:</label>
          <input
            type="text"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="example@gmail.com"
            style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
          />
          {errors.email && <p style={{ color: "red", fontSize: "12px" }}>{errors.email}</p>}
        </div>

        {/* Aadhar */}
        <div style={{ marginBottom: "30px" }}>
          <label>Aadhar Number:</label>
          <input
            type="text"
            name="aadhar"
            value={form.aadhar}
            onChange={handleChange}
            placeholder="12-digit Aadhar number"
            style={{ width: "100%", padding: "10px", borderRadius: "5px", border: "1px solid #ccc" }}
          />
          {errors.aadhar && <p style={{ color: "red", fontSize: "12px" }}>{errors.aadhar}</p>}
        </div>

        <button
          type="submit"
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "5px",
            border: "none",
            backgroundColor: "#00796b",
            color: "white",
            fontSize: "16px",
            cursor: "pointer",
          }}
        >
          Login
        </button>
      </form>
    </div>
  );
};

export default Login;