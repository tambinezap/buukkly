// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { adminLogin } from "../api/admin";
// import logo from "../assets/logo.png";
// import { arrogantAdminLoginPageStyles as s } from "../assets/dummyStyles";

// export default function AdminLoginPage() {
//   const navigate = useNavigate();
//   const [form, setForm] = useState({ email: "", password: "" });
//   const [loading, setLoading] = useState(false);
//   const [message, setMessage] = useState("");

//   useEffect(() => {
//     if (localStorage.getItem("adminToken")) {
//       navigate("/admin/dashboard", { replace: true });
//     }
//   }, [navigate]);

//   const handleChange = (field) => (event) => {
//     setForm((prev) => ({ ...prev, [field]: event.target.value }));
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     if (!form.email.trim() || !form.password) {
//       setMessage("Please enter both email and password.");
//       return;
//     }

//     setLoading(true);
//     setMessage("");

//     try {
//       const response = await adminLogin({
//         email: form.email.trim(),
//         password: form.password,
//       });

//       const token = response?.data?.token || response?.token;
//       if (token) localStorage.setItem("adminToken", token);

//       navigate("/admin/dashboard", { replace: true });
//     } catch (error) {
//       setMessage(
//         error?.response?.data?.message ||
//           error?.message ||
//           "Failed to sign in. Please check your credentials."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className={s.pageContainer}>
//       <div className={s.card}>
//         {/* LEFT — Dark stage with orange shapes */}
//         <div className={s.leftPanel}>
//           <div className={s.blobTopRight} />
//           <div className={s.blobBottomLeft} />
//           <div className={s.blobCenterDot} />

//           <div className={s.logoPlate}>
//             <img src={logo} alt="Buukkly Admin" className={s.logo} />
//           </div>

//           <div className={s.leftContent}>
//             <span className={s.eyebrowPill}>Buukkly · Admin Control</span>
//             <h1 className={s.leftHeading}>
//               Welcome
//               <br />
//               to Buukkly.
//             </h1>
//             <span className={s.headingAccent}>Admin Console</span>
//             <p className={s.leftDescription}>
//               Bookings, providers, and payouts — one quiet command center.
//             </p>
//           </div>

//           <div className={s.brandHexRow}>
//             <span className={s.brandHex}>B</span>
//             <span className={s.brandName}>Buukkly</span>
//           </div>
//         </div>

//         {/* RIGHT — White clean form card */}
//         <div className={s.rightPanel}>
//           <div>
//             <h2 className={s.formTitle}>Sign in</h2>
//             <p className={s.formSubtitle}>
//               Enter your credentials to open the Buukkly dashboard
//             </p>
//           </div>

//           {message && <div className={s.messageBox}>{message}</div>}

//           <form onSubmit={handleSubmit} className={s.form} noValidate>
//             <div>
//               <label htmlFor="admin-email" className={s.inputLabel}>
//                 Email address
//               </label>
//               <input
//                 id="admin-email"
//                 name="email"
//                 type="email"
//                 autoComplete="email"
//                 value={form.email}
//                 onChange={handleChange("email")}
//                 className={s.textInput}
//                 placeholder="admin@buukkly.com"
//                 required
//               />
//             </div>

//             <div>
//               <label htmlFor="admin-password" className={s.inputLabel}>
//                 Password
//               </label>
//               <input
//                 id="admin-password"
//                 name="password"
//                 type="password"
//                 autoComplete="current-password"
//                 value={form.password}
//                 onChange={handleChange("password")}
//                 className={s.textInput}
//                 placeholder="••••••••"
//                 required
//               />
//             </div>

//             <button type="submit" disabled={loading} className={s.submitButton}>
//               {loading ? "Signing in…" : "Enter Buukkly"}
//             </button>

//             <div className={s.hintRow}>
//               <span className={s.hintDot} />
//               <span>Protected admin access · Buukkly</span>
//             </div>
//           </form>
//         </div>
//       </div>
//     </div>
//   );
// }
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, User } from "lucide-react";
import { adminLogin } from "../api/admin";
import { arrogantAdminLoginPageStyles as s } from "../assets/dummyStyles";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (localStorage.getItem("adminToken")) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [navigate]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.email.trim() || !form.password) {
      setMessage("Please enter both email and password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await adminLogin({
        email: form.email.trim(),
        password: form.password,
      });

      const token = response?.data?.token || response?.token;
      if (token) localStorage.setItem("adminToken", token);

      navigate("/admin/dashboard", { replace: true });
    } catch (error) {
      setMessage(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to sign in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={s.pageContainer}>
      <div className={s.card}>
        {/* LEFT PANEL — Orange Brand & Welcome Area */}
        <div className={s.leftPanel}>
          {/* Curved shape sweeping into the white section */}
          <div className={s.blobSweep} />
          {/* Overlapping shaded orange/dark spheres */}
          <div className={s.blobLowerLeft} />
          <div className={s.blobLowerMid} />

          <div className={s.leftContent}>
            <h1 className={s.leftHeading}>Welcome</h1>
            <p className={s.leftSubHeading}>Buukkly Admin Portal</p>
            <p className={s.leftDescription}>
              Manage bookings, providers, and payouts from one central command
              center. Sign in to access your dashboard.
            </p>
          </div>
        </div>

        {/* RIGHT PANEL — Sign-In Form */}
        <div className={s.rightPanel}>
          <h2 className={s.formTitle}>Sign in</h2>
          <p className={s.formSubtitle}>
            Enter your credentials to access the Buukkly admin dashboard
          </p>

          {message && <div className={s.messageBox}>{message}</div>}

          <form onSubmit={handleSubmit} className={s.form} noValidate>
            {/* Username / Email Field */}
            <div className={s.inputWrapper}>
              <label htmlFor="admin-email" className={s.inputLabel}>
                Email address
              </label>
              <User className={s.inputIcon} />
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange("email")}
                className={s.textInput}
                placeholder="User Name / Email address"
                required
              />
            </div>

            {/* Password Field */}
            <div className={s.inputWrapper}>
              <label htmlFor="admin-password" className={s.inputLabel}>
                Password
              </label>
              <Lock className={s.inputIcon} />
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange("password")}
                className={s.passwordInput}
                placeholder="Password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className={s.showPasswordBtn}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {/* Options Row */}
            <div className={s.optionsRow}>
              <label className={s.rememberLabel}>
                <input type="checkbox" className={s.checkbox} />
                Remember me
              </label>
              <a href="#forgot" className={s.forgotLink}>
                Forgot Password?
              </a>
            </div>

            {/* Primary Submit Button */}
            <button type="submit" disabled={loading} className={s.submitButton}>
              {loading ? "Signing in..." : "Sign in"}
            </button>

            {/* Divider */}
            <div className={s.dividerRow}>
              <div className={s.dividerLine} />
              <span className={s.dividerText}>or</span>
              <div className={s.dividerLine} />
            </div>

            {/* Secondary Button */}
            <button type="button" className={s.secondaryButton}>
              Sign in with other
            </button>
          </form>

          {/* Footer Prompt */}
          <p className={s.footerPrompt}>
            Don&apos;t have an account?
            <a href="#signup" className={s.footerLink}>
              Sign up
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}