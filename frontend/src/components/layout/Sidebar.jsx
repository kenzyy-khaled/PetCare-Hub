import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  PawPrint,
  Home,
  Heart,
  HeartHandshake,
  Stethoscope,
  CalendarDays,
  ShoppingBag,
  LayoutDashboard,
  ShieldCheck,
  Store,
  HandHeart,
  ChevronRight,
  ClipboardList,
  Package,
  CalendarCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
const publicLinks = [
  ["/", "Home", Home],
  ["/adoption", "Adoption", Heart],
  ["/services", "Pet Services", HandHeart],
  ["/marketplace", "Marketplace", ShoppingBag],
];
const roleLinks = {
  "Pet Owner": [
    ["/owner/dashboard", "My Dashboard", LayoutDashboard],
    ["/owner/pets", "My Pets", PawPrint],
    ["/adoption", "Adopt a Pet", Heart],
    ["/owner/healthcare", "Pet Health Records", Heart],
    ["/owner/appointments", "Vet Appointments", CalendarDays],
    ["/owner/adoption-requests", "Adoption Requests", HeartHandshake],
    ["/owner/service-bookings", "My Service Bookings", CalendarDays],
    ["/services", "Browse Services", CalendarDays],
    ["/marketplace", "Marketplace", ShoppingBag],
    ["/marketplace/cart", "My Cart", ShoppingBag],
  ],
  Veterinarian: [
    ["/veterinarian/dashboard", "Doctor Dashboard", Stethoscope],
    ["/veterinarian/appointments", "Appointments", CalendarCheck],
    ["/veterinarian/patients", "Patient History", ClipboardList],
  ],
  "Shelter Staff": [
    ["/shelter/dashboard", "Shelter Dashboard", LayoutDashboard],
    ["/shelter/animals", "Available Animals", PawPrint],
    ["/shelter/applications", "Adoption Requests", HeartHandshake],
  ],
  "Pet Shop Owner": [
    ["/shop/dashboard", "Shop Dashboard", Store],
    ["/shop/products", "Products & Stock", Package],
    ["/shop/bestsellers", "Best Sellers", ShoppingBag],
  ],
  "Service Provider": [
    ["/provider/dashboard", "Provider Dashboard", LayoutDashboard],
    ["/provider/bookings", "Bookings", CalendarDays],
    ["/provider/services", "My Services", HandHeart],
  ],
  Administrator: [["/admin/dashboard", "Admin Dashboard", ShieldCheck]],
};
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  function toggle() {
    if (window.matchMedia("(max-width: 760px)").matches)
      setMobileOpen((v) => !v);
    else setCollapsed((v) => !v);
  }
  function closeMobile() {
    setMobileOpen(false);
  }
  const links = user ? roleLinks[user.role] || [] : publicLinks;
  return (
    <>
      <button
        className="sidebar-toggle"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        title={mobileOpen ? "Close navigation" : "Open navigation"}
        onClick={toggle}
      >
        {<PawPrint size={23} />}
      </button>
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={closeMobile}
        />
      )}
      <aside
        className={
          "app-sidebar " +
          (collapsed ? "sidebar-collapsed " : "") +
          (mobileOpen ? "sidebar-mobile-open" : "")
        }
      >
        <div className="sidebar-brand">
          <Link to="/" onClick={closeMobile}>
            <PawPrint />{" "}
            <span className="sidebar-brand-text">
              PetCare Hub<span>.</span>
            </span>
          </Link>
          <button
            className="sidebar-collapse"
            onClick={toggle}
            aria-label="Collapse or expand navigation"
            title="Collapse or expand navigation"
          >
            <PawPrint size={19} />
          </button>
        </div>
        <div className="sidebar-scroll">
          <p className="sidebar-caption">{user ? "MY WORKSPACE" : "EXPLORE"}</p>
          {links.map(([to, label, Icon]) => (
            <Link
              onClick={closeMobile}
              className={"sidebar-link " + (pathname === to ? "selected" : "")}
              to={to}
              key={to}
              title={label}
            >
              <Icon size={18} />
              <span>{label}</span>
              <ChevronRight size={14} />
            </Link>
          ))}
        </div>
        <div className="sidebar-bottom">
          <small>Made with love for every paw 🐾</small>
        </div>
      </aside>
    </>
  );
}
