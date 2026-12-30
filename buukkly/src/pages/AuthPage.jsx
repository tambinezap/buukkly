// import { useEffect, useState } from "react";
// import { Link, useLocation, useNavigate } from "react-router-dom";
// import {
//   AlertCircle,
//   ArrowRight,
//   BadgeCheck,
//   Building2,
//   CalendarCheck,
//   Clock,
//   Lock,
//   Mail,
//   Sparkles,
//   User,
// } from "lucide-react";
// import {
//   login,
//   register,
//   requestRegistrationOtp,
//   verifyRegistrationOtp,
// } from "../api/auth";
// import logo from "../assets/logo.png";
// import { authPageStyles as s } from "../assets/dummyStyles";

// const initialForm = {
//   name: "",
//   email: "",
//   password: "",
//   businessName: "",
//   emailOtp: "",
// };

// const serviceHighlights = [
//   {
//     title: "Service Bookings",
//     desc: "Manage barbers, wedding tents, halls & event slots.",
//     icon: CalendarCheck,
//     wrapClass: s.featureIconWrapPrimary,
//     iconClass: s.featureIconPrimary,
//   },
//   {
//     title: "Live Availability",
//     desc: "Control dates, event windows & double-booking rules.",
//     icon: Clock,
//     wrapClass: s.featureIconWrapEmerald,
//     iconClass: s.featureIconEmerald,
//   },
//   {
//     title: "Verified Pros",
//     desc: "Build trust with your business profile & payouts.",
//     icon: Sparkles,
//     wrapClass: s.featureIconWrapAmber,
//     iconClass: s.featureIconAmber,
//   },
// ];

// const OTP_COOLDOWN_SECONDS = 30;
// const PASSWORD_MIN_LENGTH = 6;

// const normalizeEmail = (v = "") => String(v).trim().toLowerCase();

// const safeRedirectPath = (state) => {
//   const from = state?.from || state?.form || null;
//   const pathname = typeof from?.pathname === "string" ? from.pathname : "";
//   const search = typeof from?.search === "string" ? from.search : "";
//   const target = `${pathname}${search}`;
//   if (target && target.startsWith("/") && !target.startsWith("//")) {
//     return target;
//   }
//   return "/profile";
// };

// export default function AuthPage() {
//   const navigate = useNavigate();
//   const location = useLocation();

//   const [mode, setMode] = useState("login");
//   const [form, setForm] = useState(initialForm);
//   const [loading, setLoading] = useState(false);
//   const [otpLoading, setOtpLoading] = useState(false);
//   const [verifyingOtp, setVerifyingOtp] = useState(false);
//   const [otpSentTo, setOtpSentTo] = useState("");
//   const [otpVerified, setOtpVerified] = useState(false);
//   const [message, setMessage] = useState("");
//   const [messageType, setMessageType] = useState("info");
//   const [otpCooldown, setOtpCooldown] = useState(0);

//   const isRegister = mode === "register";
//   const redirectTo = safeRedirectPath(location.state);
//   const isCooldownActive = otpCooldown > 0;

//   // Cooldown timer — only subscribes while cooldown is active
//   useEffect(() => {
//     if (!isCooldownActive) return undefined;

//     const interval = setInterval(() => {
//       setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
//     }, 1000);

//     return () => clearInterval(interval);
//   }, [isCooldownActive]);

//   const verifyOtpCode = async (emailRaw, otpCode) => {
//     const emailNorm = normalizeEmail(emailRaw);
//     if (!isRegister || !emailNorm || otpCode.length !== 6 || verifyingOtp) {
//       return;
//     }
//     if (otpSentTo && emailNorm !== otpSentTo) return;

//     setVerifyingOtp(true);
//     try {
//       await verifyRegistrationOtp({ email: emailNorm, emailOtp: otpCode });
//       setOtpVerified(true);
//       setMessageType("success");
//       setMessage("Email verified successfully.");
//     } catch (error) {
//       setOtpVerified(false);
//       setMessageType("error");
//       setMessage(error.response?.data?.message || "Invalid or expired OTP.");
//     } finally {
//       setVerifyingOtp(false);
//     }
//   };

//   const handleChange = (event) => {
//     const { name, value } = event.target;

//     if (name === "emailOtp") {
//       const digitsOnly = value.replace(/\D/g, "").slice(0, 6);
//       setForm((prev) => ({ ...prev, emailOtp: digitsOnly }));
//       if (otpVerified) setOtpVerified(false);
//       setMessage("");

//       if (digitsOnly.length === 6 && isRegister) {
//         verifyOtpCode(form.email, digitsOnly);
//       }
//       return;
//     }

//     if (name === "email") {
//       const normalizedNext = normalizeEmail(value);
//       setForm((prev) => ({ ...prev, email: value, emailOtp: "" }));
//       if (otpVerified) setOtpVerified(false);
//       if (otpSentTo && otpSentTo !== normalizedNext) {
//         setOtpVerified(false);
//       }
//       setMessage("");
//       return;
//     }

//     setForm((prev) => ({ ...prev, [name]: value }));
//   };

//   const sendOtp = async () => {
//     const emailNorm = normalizeEmail(form.email);
//     if (!emailNorm) {
//       setMessageType("error");
//       setMessage("Enter your email first.");
//       return;
//     }

//     setOtpLoading(true);
//     setMessage("");

//     try {
//       await requestRegistrationOtp(emailNorm);
//       setOtpSentTo(emailNorm);
//       setOtpVerified(false);
//       setOtpCooldown(OTP_COOLDOWN_SECONDS);
//       setMessageType("info");
//       setMessage("Verification code sent to your email.");
//     } catch (error) {
//       setMessageType("error");
//       setMessage(error.response?.data?.message || "Could not send code.");
//     } finally {
//       setOtpLoading(false);
//     }
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     setMessage("");

//     if (isRegister) {
//       if (form.password.length < PASSWORD_MIN_LENGTH) {
//         setMessageType("error");
//         setMessage(
//           `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`
//         );
//         return;
//       }
//       if (!otpVerified) {
//         setMessageType("error");
//         setMessage("Please verify your email OTP before creating an account.");
//         return;
//       }
//     }

//     setLoading(true);

//     try {
//       const payload = isRegister
//         ? {
//             name: form.name.trim(),
//             email: normalizeEmail(form.email),
//             password: form.password,
//             businessName: form.businessName.trim(),
//             emailOtp: form.emailOtp,
//           }
//         : {
//             email: normalizeEmail(form.email),
//             password: form.password,
//           };

//       const { data } = await (isRegister ? register(payload) : login(payload));

//       if (data?.token) {
//         localStorage.setItem("token", data.token);
//       }

//       navigate(redirectTo, { replace: true });
//     } catch (error) {
//       setMessageType("error");
//       setMessage(error.response?.data?.message || "Authentication failed.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const switchMode = () => {
//     setMode(isRegister ? "login" : "register");
//     setMessage("");
//     setOtpVerified(false);
//     setOtpSentTo("");
//     setOtpCooldown(0);
//     setVerifyingOtp(false);
//     setForm(initialForm);
//   };

//   const messageClass =
//     messageType === "success"
//       ? s.messageSuccess
//       : messageType === "error"
//       ? s.messageError
//       : s.message;

//   const submitDisabled = loading || (isRegister && !otpVerified);

//   return (
//     <div className={s.pageBg}>
//       <div className={s.gridContainer}>
//         <section className={s.brandSection}>
//           <div className={s.logoRow}>
//             <img src={logo} className={s.logoImg} alt="Buukkly" />
//             <span className={s.brandName}>Buukkly</span>
//           </div>

//           <h1 className={s.mainHeading}>
//             A calm booking desk for{" "}
//             <span className={s.gradientText}>service businesses.</span>
//           </h1>

//           <p className={s.subtitle}>
//             Create your business profile, list services like barbering, wedding
//             tents, or event halls, set availability, and manage bookings in one
//             place.
//           </p>

//           <div className={s.featureGrid}>
//             {serviceHighlights.map(
//               ({ title, desc, icon: Icon, wrapClass, iconClass }) => (
//                 <div key={title} className={s.featureCard}>
//                   <div className={wrapClass}>
//                     <Icon className={iconClass} />
//                   </div>
//                   <div>
//                     <h2 className={s.featureTitle}>{title}</h2>
//                     <p className={s.featureDesc}>{desc}</p>
//                   </div>
//                 </div>
//               )
//             )}
//           </div>
//         </section>

//         <section className={s.formCard}>
//           <h2 className={s.formHeading}>
//             {isRegister ? "Create account" : "Welcome back"}
//           </h2>
//           <p className={s.formSubtitle}>
//             {isRegister
//               ? "Set up your service business in minutes"
//               : "Log in to manage your bookings"}
//           </p>

//           <form onSubmit={handleSubmit} className={s.form} noValidate>
//             {isRegister && (
//               <>
//                 <div>
//                   <label htmlFor="auth-name" className={s.inputLabel}>
//                     Name
//                   </label>
//                   <div className={s.inputWrapper}>
//                     <User className={s.inputIcon} />
//                     <input
//                       id="auth-name"
//                       name="name"
//                       value={form.name}
//                       onChange={handleChange}
//                       placeholder="Your full name"
//                       className={s.inputField}
//                       autoComplete="name"
//                       required
//                     />
//                   </div>
//                 </div>

//                 <div>
//                   <label htmlFor="auth-business" className={s.inputLabel}>
//                     Business Name
//                   </label>
//                   <div className={s.inputWrapper}>
//                     <Building2 className={s.inputIcon} />
//                     <input
//                       id="auth-business"
//                       name="businessName"
//                       value={form.businessName}
//                       onChange={handleChange}
//                       placeholder="e.g. Royal Tents, Crown Barber, Grand Hall"
//                       className={s.inputField}
//                       autoComplete="organization"
//                       required
//                     />
//                   </div>
//                 </div>
//               </>
//             )}

//             <div>
//               <label htmlFor="auth-email" className={s.inputLabel}>
//                 Email
//               </label>
//               <div className={s.inputWrapper}>
//                 <Mail className={s.inputIcon} />
//                 <input
//                   id="auth-email"
//                   type="email"
//                   name="email"
//                   value={form.email}
//                   onChange={handleChange}
//                   placeholder="you@business.com"
//                   className={s.inputField}
//                   autoComplete="email"
//                   required
//                 />
//               </div>
//             </div>

//             {isRegister && (
//               <div className={s.otpContainer}>
//                 <label htmlFor="auth-otp" className={s.otpLabel}>
//                   Email Verification Code
//                 </label>
//                 <div className={s.otpGrid}>
//                   <input
//                     id="auth-otp"
//                     name="emailOtp"
//                     value={form.emailOtp}
//                     onChange={handleChange}
//                     className={s.otpField}
//                     placeholder="Enter 6-digit code"
//                     autoComplete="one-time-code"
//                     inputMode="numeric"
//                     pattern="[0-9]*"
//                     maxLength={6}
//                   />

//                   {otpVerified ? (
//                     <button
//                       type="button"
//                       disabled
//                       className={s.otpVerifiedButton}
//                       aria-live="polite"
//                     >
//                       <BadgeCheck className={s.otpVerifiedIcon} />
//                       Verified
//                     </button>
//                   ) : (
//                     <button
//                       type="button"
//                       onClick={sendOtp}
//                       disabled={
//                         otpLoading ||
//                         verifyingOtp ||
//                         !form.email ||
//                         isCooldownActive
//                       }
//                       className={s.otpButton}
//                     >
//                       {otpLoading
//                         ? "Sending..."
//                         : verifyingOtp
//                         ? "Verifying..."
//                         : isCooldownActive
//                         ? `Resend (${otpCooldown}s)`
//                         : otpSentTo === normalizeEmail(form.email)
//                         ? "Resend code"
//                         : "Send code"}
//                     </button>
//                   )}
//                 </div>
//               </div>
//             )}

//             <div>
//               <label htmlFor="auth-password" className={s.inputLabel}>
//                 Password
//               </label>
//               <div className={s.inputWrapper}>
//                 <Lock className={s.inputIcon} />
//                 <input
//                   id="auth-password"
//                   type="password"
//                   name="password"
//                   value={form.password}
//                   onChange={handleChange}
//                   placeholder="Enter your password"
//                   className={s.inputField}
//                   autoComplete={isRegister ? "new-password" : "current-password"}
//                   minLength={isRegister ? PASSWORD_MIN_LENGTH : undefined}
//                   required
//                 />
//               </div>
//             </div>

//             <button
//               type="submit"
//               disabled={submitDisabled}
//               className={s.submitBtn}
//             >
//               {loading
//                 ? "Please wait..."
//                 : isRegister
//                 ? "Create account"
//                 : "Log in"}
//               <ArrowRight className={s.submitIcon} />
//             </button>

//             {message && (
//               <div role="status" className={messageClass}>
//                 <span className="inline-flex items-center gap-2">
//                   <AlertCircle className="h-4 w-4 shrink-0" />
//                   <span>{message}</span>
//                 </span>
//               </div>
//             )}
//           </form>

//           <button type="button" onClick={switchMode} className={s.toggleMode}>
//             {isRegister
//               ? "Already have an account? Log in"
//               : "Need an account? Register"}
//           </button>
//         </section>
//       </div>

//       <footer className={s.footerLinks}>
//         <Link to="/privacy" className={s.footerLink}>
//           Privacy Policy
//         </Link>
//         <Link to="/terms" className={s.footerLink}>
//           Terms of Service
//         </Link>
//       </footer>
//     </div>
//   );
// }
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  Clock,
  Lock,
  Mail,
  Sparkles,
  User,
} from "lucide-react";
import {
  login,
  register,
  requestRegistrationOtp,
  verifyRegistrationOtp,
} from "../api/auth";
import logo from "../assets/logo.png";
import { authPageStyles as s } from "../assets/dummyStyles";

const initialForm = {
  name: "",
  email: "",
  password: "",
  businessName: "",
  emailOtp: "",
};

const serviceHighlights = [
  {
    title: "Service Bookings",
    desc: "Manage barbers, wedding tents, halls & event slots.",
    icon: CalendarCheck,
    wrapClass: s.featureIconWrapPrimary,
    iconClass: s.featureIconPrimary,
  },
  {
    title: "Live Availability",
    desc: "Control dates, event windows & double-booking rules.",
    icon: Clock,
    wrapClass: s.featureIconWrapEmerald,
    iconClass: s.featureIconEmerald,
  },
  {
    title: "Verified Pros",
    desc: "Build trust with your business profile & payouts.",
    icon: Sparkles,
    wrapClass: s.featureIconWrapAmber,
    iconClass: s.featureIconAmber,
  },
];

const OTP_COOLDOWN_SECONDS = 30;
const PASSWORD_MIN_LENGTH = 6;

const normalizeEmail = (v = "") => String(v).trim().toLowerCase();

export default function AuthPage() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSentTo, setOtpSentTo] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [otpCooldown, setOtpCooldown] = useState(0);

  const isRegister = mode === "register";
  const isCooldownActive = otpCooldown > 0;

  // Cooldown timer — only subscribes while cooldown is active
  useEffect(() => {
    if (!isCooldownActive) return undefined;

    const interval = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [isCooldownActive]);

  const verifyOtpCode = async (emailRaw, otpCode) => {
    const emailNorm = normalizeEmail(emailRaw);
    if (!isRegister || !emailNorm || otpCode.length !== 6 || verifyingOtp) {
      return;
    }
    if (otpSentTo && emailNorm !== otpSentTo) return;

    setVerifyingOtp(true);
    try {
      await verifyRegistrationOtp({ email: emailNorm, emailOtp: otpCode });
      setOtpVerified(true);
      setMessageType("success");
      setMessage("Email verified successfully.");
    } catch (error) {
      setOtpVerified(false);
      setMessageType("error");
      setMessage(error.response?.data?.message || "Invalid or expired OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "emailOtp") {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 6);
      setForm((prev) => ({ ...prev, emailOtp: digitsOnly }));
      if (otpVerified) setOtpVerified(false);
      setMessage("");

      if (digitsOnly.length === 6 && isRegister) {
        verifyOtpCode(form.email, digitsOnly);
      }
      return;
    }

    if (name === "email") {
      const normalizedNext = normalizeEmail(value);
      setForm((prev) => ({ ...prev, email: value, emailOtp: "" }));
      if (otpSentTo && otpSentTo !== normalizedNext) {
        setOtpSentTo("");
        setOtpVerified(false);
      }
      setMessage("");
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const sendOtp = async () => {
    const emailNorm = normalizeEmail(form.email);
    if (!emailNorm) {
      setMessageType("error");
      setMessage("Enter your email first.");
      return;
    }

    setOtpLoading(true);
    setMessage("");

    try {
      await requestRegistrationOtp(emailNorm);
      setOtpSentTo(emailNorm);
      setOtpVerified(false);
      setOtpCooldown(OTP_COOLDOWN_SECONDS);
      setMessageType("info");
      setMessage("Verification code sent to your email.");
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.data?.message || "Could not send code.");
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    if (isRegister) {
      if (form.password.length < PASSWORD_MIN_LENGTH) {
        setMessageType("error");
        setMessage(
          `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`
        );
        return;
      }
      if (!otpVerified) {
        setMessageType("error");
        setMessage("Please verify your email OTP before creating an account.");
        return;
      }
    }

    setLoading(true);

    try {
      const payload = isRegister
        ? {
            name: form.name.trim(),
            email: normalizeEmail(form.email),
            password: form.password,
            businessName: form.businessName.trim(),
            emailOtp: form.emailOtp,
          }
        : {
            email: normalizeEmail(form.email),
            password: form.password,
          };

      const { data } = await (isRegister ? register(payload) : login(payload));

      if (data?.token) {
        try {
          localStorage.setItem("token", data.token);
        } catch {
          // ignore storage errors
        }
      }

      navigate("/profile", { replace: true });
    } catch (error) {
      setMessageType("error");
      setMessage(error.response?.data?.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setMessage("");
    setOtpVerified(false);
    setOtpSentTo("");
    setOtpCooldown(0);
    setVerifyingOtp(false);
    setForm(initialForm);
  };

  const messageClass =
    messageType === "success"
      ? s.messageSuccess
      : messageType === "error"
      ? s.messageError
      : s.message;

  const submitDisabled = loading || (isRegister && !otpVerified);

  return (
    <div className={s.pageBg}>
      <div className={s.gridContainer}>
        <section className={s.brandSection}>
          <div className={s.logoRow}>
            <img src={logo} className={s.logoImg} alt="Buukkly" />
            <span className={s.brandName}>Buukkly</span>
          </div>

          <h1 className={s.mainHeading}>
            A calm booking desk for{" "}
            <span className={s.gradientText}>service businesses.</span>
          </h1>

          <p className={s.subtitle}>
            Create your business profile, list services like barbering, wedding
            tents, or event halls, set availability, and manage bookings in one
            place.
          </p>

          <div className={s.featureGrid}>
            {serviceHighlights.map(
              ({ title, desc, icon: Icon, wrapClass, iconClass }) => (
                <div key={title} className={s.featureCard}>
                  <div className={wrapClass}>
                    <Icon className={iconClass} />
                  </div>
                  <div>
                    <h2 className={s.featureTitle}>{title}</h2>
                    <p className={s.featureDesc}>{desc}</p>
                  </div>
                </div>
              )
            )}
          </div>
        </section>

        <section className={s.formCard}>
          <h2 className={s.formHeading}>
            {isRegister ? "Create account" : "Welcome back"}
          </h2>
          <p className={s.formSubtitle}>
            {isRegister
              ? "Set up your service business in minutes"
              : "Log in to manage your bookings"}
          </p>

          <form onSubmit={handleSubmit} className={s.form} noValidate>
            {isRegister && (
              <>
                <div>
                  <label htmlFor="auth-name" className={s.inputLabel}>
                    Name
                  </label>
                  <div className={s.inputWrapper}>
                    <User className={s.inputIcon} />
                    <input
                      id="auth-name"
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className={s.inputField}
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-business" className={s.inputLabel}>
                    Business Name
                  </label>
                  <div className={s.inputWrapper}>
                    <Building2 className={s.inputIcon} />
                    <input
                      id="auth-business"
                      name="businessName"
                      value={form.businessName}
                      onChange={handleChange}
                      placeholder="e.g. Royal Tents, Crown Barber, Grand Hall"
                      className={s.inputField}
                      autoComplete="organization"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className={s.inputLabel}>
                Email
              </label>
              <div className={s.inputWrapper}>
                <Mail className={s.inputIcon} />
                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@business.com"
                  className={s.inputField}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {isRegister && (
              <div className={s.otpContainer}>
                <label htmlFor="auth-otp" className={s.otpLabel}>
                  Email Verification Code
                </label>
                <div className={s.otpGrid}>
                  <input
                    id="auth-otp"
                    name="emailOtp"
                    value={form.emailOtp}
                    onChange={handleChange}
                    className={s.otpField}
                    placeholder="Enter 6-digit code"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                  />

                  {otpVerified ? (
                    <button
                      type="button"
                      disabled
                      className={s.otpVerifiedButton}
                      aria-live="polite"
                    >
                      <BadgeCheck className={s.otpVerifiedIcon} />
                      Verified
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={sendOtp}
                      disabled={
                        otpLoading ||
                        verifyingOtp ||
                        !form.email ||
                        isCooldownActive
                      }
                      className={s.otpButton}
                    >
                      {otpLoading
                        ? "Sending..."
                        : verifyingOtp
                        ? "Verifying..."
                        : isCooldownActive
                        ? `Resend (${otpCooldown}s)`
                        : otpSentTo === normalizeEmail(form.email)
                        ? "Resend code"
                        : "Send code"}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-password" className={s.inputLabel}>
                Password
              </label>
              <div className={s.inputWrapper}>
                <Lock className={s.inputIcon} />
                <input
                  id="auth-password"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={s.inputField}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={isRegister ? PASSWORD_MIN_LENGTH : undefined}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitDisabled}
              className={s.submitBtn}
            >
              {loading
                ? "Please wait..."
                : isRegister
                ? "Create account"
                : "Log in"}
              <ArrowRight className={s.submitIcon} />
            </button>

            {message && (
              <div role="status" className={messageClass}>
                <span className="inline-flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </span>
              </div>
            )}
          </form>

          <button type="button" onClick={switchMode} className={s.toggleMode}>
            {isRegister
              ? "Already have an account? Log in"
              : "Need an account? Register"}
          </button>
        </section>
      </div>

      <footer className={s.footerLinks}>
        <Link to="/privacy" className={s.footerLink}>
          Privacy Policy
        </Link>
        <Link to="/terms" className={s.footerLink}>
          Terms of Service
        </Link>
      </footer>
    </div>
  );
}