// import { useEffect, useRef, useState } from "react";
// import { Link, NavLink, useNavigate } from "react-router-dom";
// import { ChevronDown, LogOut, Menu, X } from "lucide-react";
// import { getMe } from "../api/auth";
// import logo from "../assets/logo.png";
// import { appLayoutStyles as s } from "../assets/dummyStyles";

// const navItems = [
//   { to: "/explore", label: "Marketplace" },
//   { to: "/my-bookings", label: "My bookings" },
  { to: "/notifications", label: "Notifications" },
  { to: "/notifications", label: "Notifications" },
//   { to: "/calendar", label: "Calendar" },
//   { to: "/", label: "Dashboard" },
//   { to: "/profile", label: "Profile" },
//   { to: "/services", label: "Services" },
//   { to: "/availability", label: "Availability" },
//   { to: "/bookings", label: "Bookings" },
//   { to: "/payments", label: "Payments" },
// ];

// export default function AppLayout({ children }) {
//   const navigate = useNavigate();
//   const hasToken = Boolean(localStorage.getItem("token"));
//   const [user, setUser] = useState(null);
//   const [dropdownOpen, setDropdownOpen] = useState(false);
//   const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
//   const dropdownRef = useRef(null);

//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       if (
//         dropdownRef.current &&
//         !dropdownRef.current.contains(event.target)
//       ) {
//         setDropdownOpen(false);
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   useEffect(() => {
//     if (!hasToken) {
//       setUser(null);
//       return undefined;
//     }

//     let isActive = true;

//     getMe()
//       .then(({ data }) => {
//         if (isActive) {
//           setUser(data?.user ?? null);
//         }
//       })
//       .catch(() => {
//         if (isActive) {
//           setUser(null);
//         }
//       });

//     return () => {
//       isActive = false;
//     };
//   }, [hasToken]);

//   const Logout = () => {
//     localStorage.removeItem("token");
//     setUser(null);
//     setDropdownOpen(false);
//     setMobileMenuOpen(false);
//     navigate("/login");
//   };

//   const displayName =
//     user?.businessName || user?.name || "Buukkly Service Provider";
//   const avatarInitial = displayName.slice(0, 1).toUpperCase();

//   return (
//     <div className={s.container}>
//       <header className={s.header}>
//         <div className={s.headerInner}>
//           <Link to="/" className={s.logoLink}>
//             <img src={logo} alt="Buukkly" className={s.logoImg} />
//           </Link>

//           {/* Desktop navigation — wrapped in a container for styling */}
//           <nav aria-label="Primary navigation" className={s.navDesktop}>
//             {navItems.map((item) => (
//               <NavLink
//                 key={item.to}
//                 to={item.to}
//                 end={item.to === "/"}
//                 className={({ isActive }) =>
//                   isActive ? s.navLinkActive : s.navLinkInactive
//                 }
//               >
//                 {item.label}
//               </NavLink>
//             ))}
//           </nav>

//           {/* Right section */}
//           <div className={s.rightSection}>
//             {hasToken ? (
//               <div className={s.accountMenu} ref={dropdownRef}>
//                 <button
//                   type="button"
//                   onClick={() => setDropdownOpen((prev) => !prev)}
//                   className={s.avatarButton}
//                 >
//                   <div className={s.avatarCircle}>{avatarInitial}</div>
//                   <span className={s.displayName}>{displayName}</span>
//                   <ChevronDown
//                     className={
//                       dropdownOpen
//                         ? `${s.chevron} ${s.chevronOpen}`
//                         : s.chevron
//                     }
//                   />
//                 </button>

//                 {dropdownOpen && (
//                   <div className={s.dropdown}>
//                     <button
//                       type="button"
//                       onClick={() => {
//                         setDropdownOpen(false);
//                         Logout();
//                       }}
//                       className={s.logoutButton}
//                     >
//                       <LogOut className={s.logoutIcon} />
//                       <span>Logout</span>
//                     </button>
//                   </div>
//                 )}
//               </div>
//             ) : (
//               <Link to="/login" className={s.loginLink}>
//                 Log in
//               </Link>
//             )}

//             {/* Mobile menu button */}
//             <button
//               type="button"
//               className={s.mobileMenuButton}
//               onClick={() => setMobileMenuOpen((prev) => !prev)}
//               aria-label={mobileMenuOpen ? "Close main menu" : "Open main menu"}
//             >
//               <span className={s.srOnly}>Toggle main menu</span>
//               {mobileMenuOpen ? (
//                 <X className={s.mobileMenuIcon} aria-hidden="true" />
//               ) : (
//                 <Menu className={s.mobileMenuIcon} aria-hidden="true" />
//               )}
//             </button>
//           </div>
//         </div>

//         {mobileMenuOpen && (
//           <nav aria-label="Mobile navigation" className={s.mobileNav}>
//             <div className={s.mobileNavInner}>
//               {navItems.map((item) => (
//                 <NavLink
//                   key={item.to}
//                   to={item.to}
//                   end={item.to === "/"}
//                   onClick={() => setMobileMenuOpen(false)}
//                   className={({ isActive }) =>
//                     isActive
//                       ? s.mobileNavLinkActive
//                       : s.mobileNavLinkInactive
//                   }
//                 >
//                   {item.label}
//                 </NavLink>
//               ))}
//             </div>
//           </nav>
//         )}
//       </header>

//       <main className={s.main}>{children}</main>

//       <footer className={s.footerBrandSection}>
//         <div className={s.footerCard}>
//           <div className={s.footerCardTop}>
//             <div className={s.footerBrandMark}>
//               <img src={logo} className={s.footerMiniLogo} alt="Buukkly" />
//               <span className={s.footerCopyright}>
//                 © 2026 Buukkly. All rights reserved.
//               </span>
//               <div className={s.footerLinks}>
//                 <Link to="/privacy" className={s.footerLink}>
//                   Privacy Policy
//                 </Link>
//                 <span className={s.footerSeparator}>·</span>
//                 <Link to="/terms" className={s.footerLink}>
//                   Terms of Service
//                 </Link>
//               </div>
//             </div>

//             <div className={s.footerCreditWrapper}>
//               <a href="/services" className={s.footerLink}>
//                 Service Marketplace · Venues, Tents &amp; Pros
//               </a>
//             </div>
//           </div>
//         </div>
//       </footer>
//     </div>
//   );
// }
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { getMe } from "../api/auth";
import logo from "../assets/logo.png";
import { appLayoutStyles as s } from "../assets/dummyStyles";

const navItems = [
  { to: "/explore", label: "Marketplace" },
  { to: "/my-bookings", label: "My bookings" },
  { to: "/", label: "Dashboard" },
  { to: "/profile", label: "Profile" },
  { to: "/services", label: "Services" },
  { to: "/availability", label: "Availability" },
  { to: "/bookings", label: "Bookings" },
];

export default function AppLayout({ children }) {
  const navigate = useNavigate();
  const hasToken = Boolean(localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!hasToken) {
      return undefined;
    }

    let isActive = true;

    getMe()
      .then(({ data }) => {
        if (isActive) {
          setUser(data?.user ?? null);
        }
      })
      .catch(() => {
        if (isActive) {
          setUser(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [hasToken]);

  const Logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate("/login");
  };

  const activeUser = hasToken ? user : null;
  const displayName =
    activeUser?.businessName || activeUser?.name || "Buukkly Service Provider";
  const avatarInitial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className={s.container}>
      <header className={s.header}>
        <div className={s.headerInner}>
          <Link to="/" className={s.logoLink}>
            <img src={logo} alt="Buukkly" className={s.logoImg} />
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Primary navigation" className={s.navDesktop}>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  isActive ? s.navLinkActive : s.navLinkInactive
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right section */}
          <div className={s.rightSection}>
            {hasToken ? (
              <div className={s.accountMenu} ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  className={s.avatarButton}
                >
                  <div className={s.avatarCircle}>{avatarInitial}</div>
                  <span className={s.displayName}>{displayName}</span>
                  <ChevronDown
                    className={
                      dropdownOpen
                        ? `${s.chevron} ${s.chevronOpen}`
                        : s.chevron
                    }
                  />
                </button>

                {dropdownOpen && (
                  <div className={s.dropdown}>
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        Logout();
                      }}
                      className={s.logoutButton}
                    >
                      <LogOut className={s.logoutIcon} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className={s.loginLink}>
                Log in
              </Link>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              className={s.mobileMenuButton}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close main menu" : "Open main menu"}
            >
              <span className={s.srOnly}>Toggle main menu</span>
              {mobileMenuOpen ? (
                <X className={s.mobileMenuIcon} aria-hidden="true" />
              ) : (
                <Menu className={s.mobileMenuIcon} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav aria-label="Mobile navigation" className={s.mobileNav}>
            <div className={s.mobileNavInner}>
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    isActive
                      ? s.mobileNavLinkActive
                      : s.mobileNavLinkInactive
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className={s.main}>{children}</main>

      <footer className={s.footerBrandSection}>
        <div className={s.footerCard}>
          <div className={s.footerCardTop}>
            <div className={s.footerBrandMark}>
              <img src={logo} className={s.footerMiniLogo} alt="Buukkly" />
              <span className={s.footerCopyright}>
                © 2026 Buukkly. All rights reserved.
              </span>
              <div className={s.footerLinks}>
                <Link to="/privacy" className={s.footerLink}>
                  Privacy Policy
                </Link>
                <span className={s.footerSeparator}>·</span>
                <Link to="/terms" className={s.footerLink}>
                  Terms of Service
                </Link>
              </div>
            </div>

            <div className={s.footerCreditWrapper}>
              <Link to="/services" className={s.footerLink}>
                Service Marketplace · Venues, Tents &amp; Pros
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}