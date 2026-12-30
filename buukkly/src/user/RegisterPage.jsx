import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { requestOtp, verifyOtp, register, extractErrorMessage } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState("email"); // "email" | "form"
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({
    name: "",
    password: "",
    businessName: "",
    businessDescription: "",
    timezone: "Africa/Kigali",
    emailOtp: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const sendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await requestOtp(email.trim());
      setInfo(res?.message || "OTP sent — check your email.");
      setStep("form");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not send OTP"));
    } finally {
      setBusy(false);
    }
  };

  const onChange = (field) => (e) =>
    setForm((p) => ({ ...p, [field]: e.target.value }));

  const submitRegister = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: email.trim(),
        password: form.password,
        businessName: form.businessName.trim(),
        businessDescription: form.businessDescription.trim(),
        timezone: form.timezone,
        emailOtp: form.emailOtp.trim(),
      });
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed"));
    } finally {
      setBusy(false);
    }
  };

  /* Optional: verify-only step (some backends require it) */
  const verifyOnly = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await verifyOtp({ email: email.trim(), emailOtp: form.emailOtp.trim() });
      setInfo(res?.message || "OTP verified");
    } catch (err) {
      setError(extractErrorMessage(err, "OTP verification failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0e2129] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[28px] border border-[#0e2129]/10 p-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]">
        <h1 className="text-[28px] font-extrabold">Create your Buukkly account</h1>
        <p className="mt-1 text-[13px] font-medium text-[#0e2129]/60">
          {step === "email"
            ? "Enter your email to receive an OTP."
            : "Enter the OTP we sent and finish your profile."}
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-[#0e2129] px-4 py-3 text-[13px] font-bold text-[#f26e3d]">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-xl border border-[#f26e3d]/40 bg-[#f26e3d]/10 px-4 py-3 text-[13px] font-bold text-[#f26e3d]">
            {info}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={sendOtp} className="mt-6 space-y-4">
            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
                placeholder="you@example.com"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#0e2129] px-6 py-3.5 text-[15px] font-extrabold text-[#f26e3d] disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send OTP"}
            </button>
          </form>
        )}

        {step === "form" && (
          <form onSubmit={submitRegister} className="mt-6 space-y-4">
            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Email OTP
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                value={form.emailOtp}
                onChange={onChange("emailOtp")}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold tracking-widest outline-none focus:border-[#f26e3d]"
                placeholder="259383"
              />
            </label>

            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Name
              <input
                type="text"
                required
                value={form.name}
                onChange={onChange("name")}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
                placeholder="Your full name"
              />
            </label>

            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Password
              <input
                type="password"
                required
                value={form.password}
                onChange={onChange("password")}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
                placeholder="••••••••"
              />
            </label>

            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Business name
              <input
                type="text"
                value={form.businessName}
                onChange={onChange("businessName")}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
                placeholder="e.g. Test Studio"
              />
            </label>

            <label className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
              Business description
              <input
                type="text"
                value={form.businessDescription}
                onChange={onChange("businessDescription")}
                className="mt-2 w-full rounded-xl border border-[#0e2129]/15 px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
                placeholder="Short description"
              />
            </label>

            <button
              type="button"
              onClick={verifyOnly}
              disabled={busy}
              className="w-full rounded-xl border border-[#0e2129]/20 bg-white px-6 py-3 text-[13px] font-extrabold text-[#0e2129] disabled:opacity-60"
            >
              Verify OTP only
            </button>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#0e2129] px-6 py-3.5 text-[15px] font-extrabold text-[#f26e3d] disabled:opacity-60"
            >
              {busy ? "Creating…" : "Create account"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-[13px] font-semibold text-[#0e2129]/60">
          Already have an account?{" "}
          <Link to="/login" className="text-[#f26e3d] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}