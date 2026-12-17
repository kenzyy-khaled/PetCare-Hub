import { createContext, useContext, useEffect, useMemo, useState } from "react";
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
    aliases: ["owner@pawpals.demo", "owner@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
  {
    role: "Veterinarian",
    name: "Dr. Mariam Ahmed",
    email: "vet@petcarehub.demo",
    password: DEMO_PASSWORD,
    aliases: ["vet@pawpals.demo", "vet@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
  {
    role: "Shelter Staff",
    name: "Sara Mahmoud",
    email: "shelter@petcarehub.demo",
    password: DEMO_PASSWORD,
    aliases: ["shelter@pawpals.demo", "shelter@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
  {
    role: "Pet Shop Owner",
    name: "Omar Khaled",
    email: "shop@petcarehub.demo",
    password: DEMO_PASSWORD,
    aliases: ["shop@pawpals.demo", "shop@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
  {
    role: "Service Provider",
    name: "Nour Ali",
    email: "provider@petcarehub.demo",
    password: DEMO_PASSWORD,
    aliases: ["provider@pawpals.demo", "provider@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
  {
    role: "Administrator",
    name: "Youssef Ibrahim",
    email: "admin@petcarehub.demo",
    password: DEMO_PASSWORD,
    aliases: ["admin@pawpals.demo", "admin@PetCare Hub.demo"],
    oldPasswords: ["Pawpals123", "PetCare Hub123"],
  },
];
function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    readStorage(
      "petcarehub-demo-user",
      readStorage("PetCare Hub-demo-user", null),
    ),
  );
  const [registered, setRegistered] = useState(() =>
    readStorage(
      "petcarehub-demo-accounts",
      readStorage("PetCare Hub-demo-accounts", []),
    ),
  );
  useEffect(() => {
    if (user)
      localStorage.setItem("petcarehub-demo-user", JSON.stringify(user));
    else localStorage.removeItem("petcarehub-demo-user");
    localStorage.removeItem("PetCare Hub-demo-user");
  }, [user]);
  useEffect(() => {
    localStorage.setItem(
      "petcarehub-demo-accounts",
      JSON.stringify(registered),
    );
  }, [registered]);
  const value = useMemo(
    () => ({
      user,
      login: (email, password, role) => {
        const normalized = (email || "").trim().toLowerCase();
        const demo = demoAccounts.find(
          (a) =>
            [a.email, ...(a.aliases || [])].some(
              (e) => e.toLowerCase() === normalized,
            ) && [a.password, ...(a.oldPasswords || [])].includes(password),
        );
        const account =
          demo ||
          registered.find(
            (a) =>
              a.email?.trim().toLowerCase() === normalized &&
              a.password === password,
          );
        if (!account || (role && account.role !== role))
          return {
            ok: false,
            message:
              "The email, password, or account type is incorrect. Choose a demo account or check your details.",
          };
        const session = {
          name: account.name,
          email: account.email,
          role: account.role,
        };
        setUser(session);
        return { ok: true, user: session };
      },
      register: (details) => {
        const email = details.email.trim().toLowerCase();
        if (
          [...demoAccounts, ...registered].some(
            (a) =>
              a.email?.toLowerCase() === email ||
              (a.aliases || []).some((x) => x.toLowerCase() === email),
          )
        )
          return {
            ok: false,
            message: "This email is already registered. Please log in instead.",
          };
        const account = { ...details, email, name: details.name.trim() };
        setRegistered((prev) => [...prev, account]);
        const session = {
          name: account.name,
          email: account.email,
          role: account.role,
        };
        setUser(session);
        return { ok: true, user: session };
      },
      logout: () => {
        localStorage.removeItem("petcarehub-demo-user");
        localStorage.removeItem("PetCare Hub-demo-user");
        sessionStorage.removeItem("petcare-selected-adoption");
        sessionStorage.removeItem("petcare-pending-service");
        sessionStorage.removeItem("petcare-pending-service-date");
        sessionStorage.removeItem("petcare-pending-product");
        localStorage.removeItem("petcare-cart");
        if (user?.email) localStorage.removeItem(`petcare-cart-${user.email}`);
        setUser(null);
      },
    }),
    [user, registered],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  return useContext(AuthContext);
}
