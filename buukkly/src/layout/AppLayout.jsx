import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, Moon, Sun, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.png";
import {
  getUserPersona,
  getNavForPersona,
} from "./appNavigation";
import { appLayoutStyles as s } from "../assets/dummyStyles";


const getInitialTheme = () => {
  const saved = localStorage.getItem("buukklyTheme");
  return saved === "dark" || saved === "light" ? saved : "light";
};

export default function AppLayout({ children }) {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, loading } = useAuth();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const dropdownRef = useRef(null);

  // Theme sync — attribute + localStorage
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("buukklyTheme", theme);
  }, [theme]);

  // Click-outside + Escape close the dropdown & mobile menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Close mobile menu on navigation
  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = () => {
    // AuthContext clears the token and user state; interceptor handles
    // the redirect if a request 401s — but we handle it explicitly here
    logout();
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate("/login", { replace: true });
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  // Persona-aware navigation
  const persona = getUserPersona(user);
  const navItems = getNavForPersona(persona);

  // Display strings
  const displayName =
    user?.businessName || user?.name || (loading ? "Loading…" : "Guest");
  const roleLabel =
    persona === "provider" ? "Service Provider" : "Customer";
  const avatarInitial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className={s.container} data-theme={theme}>
      <header className={s.header}>
        <div className={s.headerInner}>
          {/* ---------- Header Left — hamburger + brand ---------- */}
          <div className={s.headerLeft}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Toggle navigation menu"
              className={s.mobileMenuBtn}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link to={persona === "provider" ? "/dashboard" : "/"} className={s.brandLink}>
              <img src={logo} alt="Buukkly" className={s.logoImg} />
            </Link>
          </div>

          {/* ---------- Header Center — desktop nav ---------- */}
          <nav aria-label="Primary navigation" className={s.nav}>
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/" || to === "/dashboard"}
                className={({ isActive }) =>
                  isActive ? s.navLinkActive : s.navLinkInactive
                }
              >
                {Icon && <Icon size={16} />}
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* ---------- Header Right — theme + profile ---------- */}
          <div className={s.headerRight}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className={s.themeToggleBtn}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              <span className={s.themeToggleLabel}>
                {theme === "light" ? "Dark" : "Light"}
              </span>
            </button>

            {isAuthenticated ? (
              <div ref={dropdownRef} className={s.profileMenu}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((p) => !p)}
                  className={s.profileTrigger}
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                >
                  <span className={s.avatarBadge}>{avatarInitial}</span>
                  <span className={s.displayName}>{displayName}</span>
                </button>

                {dropdownOpen && (
                  <div className={s.dropdownMenu} role="menu">
                    <div className={s.dropdownHeader}>
                      <strong>{displayName}</strong>
                      <span>{roleLabel}</span>
                    </div>

                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className={s.dropdownItem}
                      role="menuitem"
                    >
                      <User size={15} />
                      <span>
                        {persona === "provider" ? "Business Profile" : "Profile"}
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className={s.dropdownItem}
                      role="menuitem"
                    >
                      <LogOut size={15} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className={s.loginLink}>
                Sign In
              </Link>
            )}
          </div>
        </div>

        {/* ---------- Mobile nav (collapsed) ---------- */}
        {mobileMenuOpen && (
          <nav aria-label="Mobile navigation" className={s.mobileNav}>
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/" || to === "/dashboard"}
                onClick={closeMobileMenu}
                className={({ isActive }) =>
                  isActive ? s.mobileNavLinkActive : s.mobileNavLinkInactive
                }
              >
                {Icon && <Icon size={16} />}
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/* ---------- Main content ---------- */}
      <main className={s.main}>{children}</main>
    </div>
  );
}