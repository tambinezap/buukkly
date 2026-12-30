import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, extractErrorMessage } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onChange = (field) => (e) =>
    setForm((p) => ({ ...p, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0e2129] flex items-center justify-center p-6">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-[28px] border border-[#0e2129]/10 p-8 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]"
      >
        <h1 className="text-[28px] font-extrabold">Sign in to Buukkly</h1>
        <p className="mt-1 text-[13px] font-medium text-[#0e2129]/60">
          Log in to manage your bookings
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-[#0e2129] px-4 py-3 text-[13px] font-bold text-[#f26e3d]">
            {error}
          </div>
        )}

        <label className="mt-6 block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
          Email
          <input
            type="email"
            required
            value={form.email}
            onChange={onChange("email")}
            className="mt-2 w-full rounded-xl border border-[#0e2129]/15 bg-white px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
            placeholder="you@example.com"
          />
        </label>

        <label className="mt-4 block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e2129]/70">
          Password
          <input
            type="password"
            required
            value={form.password}
            onChange={onChange("password")}
            className="mt-2 w-full rounded-xl border border-[#0e2129]/15 bg-white px-4 py-3.5 text-[14px] font-semibold outline-none focus:border-[#f26e3d]"
            placeholder="••••••••"
          />
        </label>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-[#0e2129] px-6 py-3.5 text-[15px] font-extrabold text-[#f26e3d] disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>

        <p className="mt-5 text-center text-[13px] font-semibold text-[#0e2129]/60">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-[#f26e3d] underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}