
// // import { Navigate, Route, Routes, useLocation } from "react-router-dom";
// // import { ToastProvider } from "./context/ToastContext";

// // import AdminLoginPage from "./admin/AdminLoginPage";
// // import AdminDashboardPage from "./admin/AdminDashboardPage";
// // import AuthPage from "./pages/AuthPage";
// // import DashboardPage from "./pages/DashboardPage";


// // const TOKEN_KEY = "token";
// // const ADMIN_TOKEN_KEY = "adminToken";

// // const readToken = (key) => {
// //   try {
// //     return Boolean(localStorage.getItem(key));
// //   } catch {
// //     return false;
// //   }
// // };

// // const ProtectedRoute = ({ children }) => {
// //   const location = useLocation();
// //   const hasToken = readToken(TOKEN_KEY);

// //   if (!hasToken) {
// //     return (
// //       <Navigate
// //         to="/login"
// //         replace
// //         state={{ from: location }}
// //       />
// //     );
// //   }

// //   return children;
// // };

// // const AdminProtectedRoute = ({ children }) => {
// //   const location = useLocation();
// //   const hasAdminToken = readToken(ADMIN_TOKEN_KEY);

// //   if (!hasAdminToken) {
// //     return (
// //       <Navigate
// //         to="/admin/login"
// //         replace
// //         state={{ from: location }}
// //       />
// //     );
// //   }

// //   return children;
// // };

// // const PublicOnlyRoute = ({ children }) => {
// //   const hasToken = readToken(TOKEN_KEY);

// //   if (hasToken) {
// //     return <Navigate to="/" replace />;
// //   }

// //   return children;
// // };

// // export default function App() {
// //   return (
// //     <ToastProvider>
// //       <Routes>
// //         {/* Provider / User Protected Routes */}
// //         <Route
// //           path="/"
// //           element={
// //             <ProtectedRoute>
// //               <DashboardPage />
// //             </ProtectedRoute>
// //           }
// //         />

// //         {/* Auth Routes */}
// //         <Route
// //           path="/login"
// //           element={
// //             <PublicOnlyRoute>
// //               <AuthPage />
// //             </PublicOnlyRoute>
// //           }
// //         />

// //         {/* Admin Routes */}
// //         <Route path="/admin/login" element={<AdminLoginPage />} />
// //         <Route
// //           path="/admin/dashboard"
// //           element={
// //             <AdminProtectedRoute>
// //               <AdminDashboardPage />
// //             </AdminProtectedRoute>
// //           }
// //         />
// //         <Route
// //           path="/admin"
// //           element={<Navigate to="/admin/dashboard" replace />}
// //         />

// //         {/* Fallback */}
// //         <Route path="*" element={<Navigate to="/" replace />} />
// //       </Routes>
// //     </ToastProvider>
// //   );
// // }
// import { Navigate, Route, Routes, useLocation } from "react-router-dom";
// import { ToastProvider } from "./context/ToastContext";

// import AdminLoginPage from "./admin/AdminLoginPage";
// import AdminDashboardPage from "./admin/AdminDashboardPage";
// import AuthPage from "./pages/AuthPage";
// import DashboardPage from "./pages/DashboardPage";
// import ProfilePage from "./pages/ProfilePage";

// const TOKEN_KEY = "token";
// const ADMIN_TOKEN_KEY = "adminToken";

// const readToken = (key) => {
//   try {
//     return Boolean(localStorage.getItem(key));
//   } catch {
//     return false;
//   }
// };

// const ProtectedRoute = ({ children }) => {
//   const location = useLocation();
//   const hasToken = readToken(TOKEN_KEY);

//   if (!hasToken) {
//     return (
//       <Navigate
//         to="/login"
//         replace
//         state={{ from: location }}
//       />
//     );
//   }

//   return children;
// };

// const AdminProtectedRoute = ({ children }) => {
//   const location = useLocation();
//   const hasAdminToken = readToken(ADMIN_TOKEN_KEY);

//   if (!hasAdminToken) {
//     return (
//       <Navigate
//         to="/admin/login"
//         replace
//         state={{ from: location }}
//       />
//     );
//   }

//   return children;
// };

// const PublicOnlyRoute = ({ children }) => {
//   const hasToken = readToken(TOKEN_KEY);

//   if (hasToken) {
//     return <Navigate to="/profile" replace />;
//   }

//   return children;
// };



// export default function App() {
//   return (
//     <ToastProvider>
//       <Routes>
//         {/* Provider / User Protected Routes */}
//         <Route
//           path="/"
//           element={
//             <ProtectedRoute>
//               <DashboardPage />
//             </ProtectedRoute>
//           }
//         />
//         <Route
//           path="/dashboard"
//           element={
//             <ProtectedRoute>
//               <DashboardPage />
//             </ProtectedRoute>
//           }
//         />
//         <Route
//           path="/profile"
//           element={
//             <ProtectedRoute>
//               <ProfilePage />
//             </ProtectedRoute>
//           }
//         />

//         {/* Auth Routes */}
//         <Route
//           path="/login"
//           element={
//             <PublicOnlyRoute>
//               <AuthPage />
//             </PublicOnlyRoute>
//           }
//         />

//         {/* Admin Routes */}
//         <Route path="/admin/login" element={<AdminLoginPage />} />
//         <Route
//           path="/admin/dashboard"
//           element={
//             <AdminProtectedRoute>
//               <AdminDashboardPage />
//             </AdminProtectedRoute>
//           }
//         />
//         <Route
//           path="/admin"
//           element={<Navigate to="/admin/dashboard" replace />}
//         />

//         {/* Fallback */}
//         <Route path="*" element={<Navigate to="/profile" replace />} />
//       </Routes>
//     </ToastProvider>
//   );
// }
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";

import AdminLoginPage from "./admin/AdminLoginPage";
import AdminDashboardPage from "./admin/AdminDashboardPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import ProfilePage from "./pages/ProfilePage";
// Uncomment these as you wire each page file:
// import ServicesPage from "./pages/ServicesPage";
// import AvailabilityPage from "./pages/AvailabilityPage";
// import PaymentsPage from "./pages/PaymentsPage";
// import PublicBookingPage from "./pages/PublicBookingPage";

const TOKEN_KEY = "token";
const ADMIN_TOKEN_KEY = "adminToken";

const readToken = (key) => {
  try {
    return Boolean(localStorage.getItem(key));
  } catch {
    return false;
  }
};

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const hasToken = readToken(TOKEN_KEY);

  if (!hasToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
};

const AdminProtectedRoute = ({ children }) => {
  const location = useLocation();
  const hasAdminToken = readToken(ADMIN_TOKEN_KEY);

  if (!hasAdminToken) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
};

const AdminPublicOnlyRoute = ({ children }) => {
  const hasAdminToken = readToken(ADMIN_TOKEN_KEY);

  if (hasAdminToken) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
};

const PublicOnlyRoute = ({ children }) => {
  const hasToken = readToken(TOKEN_KEY);

  if (hasToken) {
    return <Navigate to="/profile" replace />;
  }

  return children;
};

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* Provider / User Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Uncomment as you add these pages so nav links never fall back */}
        {/*
        <Route
          path="/services"
          element={
            <ProtectedRoute>
              <ServicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/availability"
          element={
            <ProtectedRoute>
              <AvailabilityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <ProtectedRoute>
              <PaymentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/book/:slug" element={<PublicBookingPage />} />
        */}

        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <AuthPage />
            </PublicOnlyRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/login"
          element={
            <AdminPublicOnlyRoute>
              <AdminLoginPage />
            </AdminPublicOnlyRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <AdminProtectedRoute>
              <AdminDashboardPage />
            </AdminProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={<Navigate to="/admin/dashboard" replace />}
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/profile" replace />} />
      </Routes>
    </ToastProvider>
  );
}