import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  API_TO_UI_ROLE,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  UI_TO_API_ROLE,
  authApi,
} from "../services/api.js";

const AuthContext = createContext(null);

export const rolePaths = {
  "Pet Owner": "/owner/dashboard",
  Veterinarian: "/veterinarian/dashboard",
  "Shelter Staff": "/shelter/dashboard",
  "Pet Shop Owner": "/shop/dashboard",
  "Service Provider": "/provider/dashboard",
  Administrator: "/admin/dashboard",
};

export const DEMO_PASSWORD = "PetCare123";

export const demoAccounts = [
  {
    role: "Pet Owner",
    name: "Ahmed Mohamed",
    email: "owner@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
  {
    role: "Veterinarian",
    name: "Dr. Mariam Ahmed",
    email: "vet@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
  {
    role: "Shelter Staff",
    name: "Sara Mahmoud",
    email: "shelter@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
  {
    role: "Pet Shop Owner",
    name: "Omar Khaled",
    email: "shop@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
  {
    role: "Service Provider",
    name: "Nour Ali",
    email: "provider@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
  {
    role: "Administrator",
    name: "Youssef Ibrahim",
    email: "admin@petcarehub.demo",
    password: DEMO_PASSWORD,
  },
];

function readStoredSession() {
  try {
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!rawUser || !token) return null;
    const parsed = JSON.parse(rawUser);
    if (!parsed?.email || !parsed?.role) return null;
    return { ...parsed, token };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredSession);

  useEffect(() => {
    if (user?.token) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      localStorage.setItem(AUTH_TOKEN_KEY, user.token);
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      login: async (email, password, expectedRole) => {
        try {
          const normalized = (email || "").trim().toLowerCase();
          const data = await authApi.login(normalized, password);
          const uiRole = API_TO_UI_ROLE[data.user.role] || data.user.role;

          if (expectedRole && uiRole !== expectedRole) {
            return {
              ok: false,
              message: `This account is registered as "${uiRole}". Please select "${uiRole}" and log in again.`,
            };
          }

          const session = {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            phone: data.user.phone || "",
            role: uiRole,
            apiRole: data.user.role,
            status: data.user.status,
            token: data.token,
          };
          localStorage.setItem(AUTH_TOKEN_KEY, data.token);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session));
          setUser(session);
          return { ok: true, user: session };
        } catch (error) {
          return {
            ok: false,
            message:
              error instanceof Error
                ? error.message
                : "Login failed. Please check your credentials.",
          };
        }
      },
      register: async (details) => {
        try {
          const apiRole = UI_TO_API_ROLE[details.role] || "PET_OWNER";
          await authApi.register({
            name: details.name.trim(),
            email: details.email.trim().toLowerCase(),
            password: details.password,
            phone: details.phone?.trim() || undefined,
            role: apiRole,
          });

          const loginData = await authApi.login(
            details.email.trim().toLowerCase(),
            details.password
          );
          const uiRole =
            API_TO_UI_ROLE[loginData.user.role] || loginData.user.role;
          const session = {
            id: loginData.user.id,
            name: loginData.user.name,
            email: loginData.user.email,
            phone: loginData.user.phone || "",
            role: uiRole,
            apiRole: loginData.user.role,
            status: loginData.user.status,
            token: loginData.token,
          };
          localStorage.setItem(AUTH_TOKEN_KEY, loginData.token);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session));
          setUser(session);
          return { ok: true, user: session };
        } catch (error) {
          return {
            ok: false,
            message:
              error instanceof Error
                ? error.message
                : "Registration failed. Please try again.",
          };
        }
      },
      logout: () => {
        localStorage.removeItem(AUTH_USER_KEY);
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem("PetCare Hub-demo-user");
        sessionStorage.removeItem("petcare-selected-adoption");
        sessionStorage.removeItem("petcare-pending-service");
        sessionStorage.removeItem("petcare-pending-service-id");
        sessionStorage.removeItem("petcare-pending-service-date");
        sessionStorage.removeItem("petcare-pending-product");
        sessionStorage.removeItem("petcare-pending-product-id");
        setUser(null);
      },
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
