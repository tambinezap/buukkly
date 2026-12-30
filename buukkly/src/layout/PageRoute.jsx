import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AppLayout from "./AppLayout";

/* ============================================================
 * PageRoute — wraps a page in the AppLayout + auth guard.
 *
 * Usage in App.jsx:
 *   <Route path="/services" element={<PageRoute><ServicesPage/></PageRoute>} />
 *
 * Behaviour:
 *   - While AuthContext is bootstrapping: render null (or a loader).
 *   - If not authenticated: redirect to /login, preserving the current path
 *     so the user returns here after login.
 *   - If authenticated: render <AppLayout>{children}</AppLayout>.
 * ============================================================ */

export default function PageRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    // Optional: replace with a spinner/skeleton
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm font-semibold text-[#0e2129]/60">
          Loading…
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Preserve intended destination — LoginPage reads `from` and redirects
    return (
      <Navigate
        to={`/login?from=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  return <AppLayout>{children}</AppLayout>;
}