/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getMe,
  login as loginRequest,
  register as registerRequest,
  requestRegistrationOtp as requestOtpRequest,
  verifyRegistrationOtp as verifyOtpRequest,
  updateProfile as updateProfileRequest,
} from "../api/auth";
import {
  extractErrorMessage,
  isAuthenticated,
  normalizeAuthResponse,
  normalizeUser,
  readToken,
  writeToken,
} from "../api/authHelpers";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isAuthenticated()) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await getMe();
        if (active) setUser(normalizeUser(data?.user || data));
      } catch {
        if (active) {
          writeToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setError("");
    const { data } = await loginRequest({ email, password });
    const normalized = normalizeAuthResponse(data);
    if (normalized.token) writeToken(normalized.token);
    setUser(normalized.user);
    return normalized.user;
  }, []);

  const register = useCallback(async (payload) => {
    setError("");
    const { data } = await registerRequest(payload);
    const normalized = normalizeAuthResponse(data);
    if (normalized.token) writeToken(normalized.token);
    setUser(normalized.user);
    return normalized.user;
  }, []);

  const requestOtp = useCallback(
    (email) => requestOtpRequest(email).then(({ data }) => data),
    []
  );

  const verifyOtp = useCallback(
    (payload) => verifyOtpRequest(payload).then(({ data }) => data),
    []
  );

  const refreshMe = useCallback(async () => {
    const { data } = await getMe();
    const normalized = normalizeUser(data?.user || data);
    setUser(normalized);
    return normalized;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await updateProfileRequest(payload);
    const normalized = normalizeUser(data?.user || data);
    setUser(normalized);
    return normalized;
  }, []);

  const logout = useCallback(() => {
    writeToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      setError,
      isAuthenticated: Boolean(user),
      hasToken: Boolean(readToken()),
      login,
      register,
      requestOtp,
      verifyOtp,
      refreshMe,
      updateProfile,
      logout,
      extractErrorMessage,
    }),
    [
      user,
      loading,
      error,
      login,
      register,
      requestOtp,
      verifyOtp,
      refreshMe,
      updateProfile,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}