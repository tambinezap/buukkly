import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import AdminLoginPage from "./admin/AdminLoginPage";
import AdminDashboardPage from "./admin/AdminDashboardPage";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import ProfilePage from "./pages/ProfilePage";
import ExploreServicesPage from "./pages/ExploreServicesPage";
import ServiceBookingPage from "./pages/ServiceBookingPage";
import CustomerBookingsPage from "./pages/CustomerBookingsPage";
import ProviderServicesPage from "./pages/ProviderServicesPage";
import ProviderBookingsPage from "./pages/ProviderBookingsPage";
import ProviderAvailabilityPage from "./pages/ProviderAvailabilityPage";
import BookingPaymentResultPage from "./pages/BookingPaymentResultPage";
import BookingCalendarPage from "./pages/BookingCalendarPage";
import NotificationsPage from "./pages/NotificationsPage";

const readToken = (key) => { try { return Boolean(localStorage.getItem(key)); } catch { return false; } };
const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  return readToken("token") ? children : <Navigate to="/login" replace state={{ from: location }} />;
};
const AdminProtectedRoute = ({ children }) => {
  const location = useLocation();
  return readToken("adminToken") ? children : <Navigate to="/admin/login" replace state={{ from: location }} />;
};
const PublicOnlyRoute = ({ children }) => readToken("token") ? <Navigate to="/profile" replace /> : children;

export default function App() {
 return <ToastProvider><Routes>
  <Route path="/explore" element={<ExploreServicesPage/>}/>
  <Route path="/services/view/:id" element={<ServiceBookingPage/>}/>
  <Route path="/booking/success" element={<BookingPaymentResultPage/>}/>
  <Route path="/booking/cancelled" element={<BookingPaymentResultPage cancelled/>}/>
  <Route path="/login" element={<PublicOnlyRoute><AuthPage/></PublicOnlyRoute>}/>
  <Route path="/" element={<ProtectedRoute><DashboardPage/></ProtectedRoute>}/>
  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage/></ProtectedRoute>}/>
  <Route path="/profile" element={<ProtectedRoute><ProfilePage/></ProtectedRoute>}/>
  <Route path="/services" element={<ProtectedRoute><ProviderServicesPage/></ProtectedRoute>}/>
  <Route path="/bookings" element={<ProtectedRoute><ProviderBookingsPage/></ProtectedRoute>}/>
  <Route path="/availability" element={<ProtectedRoute><ProviderAvailabilityPage/></ProtectedRoute>}/>
  <Route path="/my-bookings" element={<ProtectedRoute><CustomerBookingsPage/></ProtectedRoute>}/>
  <Route path="/calendar" element={<ProtectedRoute><BookingCalendarPage/></ProtectedRoute>}/>
  <Route path="/notifications" element={<ProtectedRoute><NotificationsPage/></ProtectedRoute>}/>
  <Route path="/admin/login" element={<AdminLoginPage/>}/>
  <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminDashboardPage/></AdminProtectedRoute>}/>
  <Route path="/admin" element={<Navigate to="/admin/dashboard" replace/>}/>
  <Route path="*" element={<Navigate to="/explore" replace/>}/>
 </Routes></ToastProvider>;
}
