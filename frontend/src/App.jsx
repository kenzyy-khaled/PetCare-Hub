import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { HomePage } from "./pages/HomePage.jsx";
import { LoginPage, RegisterPage } from "./pages/AuthPages.jsx";
import { AdoptionPage } from "./pages/AdoptionPage.jsx";
import { AdoptionCheckoutPage } from "./pages/AdoptionCheckoutPage.jsx";
import { ServicesPage } from "./pages/ServicesPage.jsx";
import { MarketplacePage } from "./pages/MarketplacePage.jsx";
import { ShopCheckoutPage } from "./pages/ShopCheckoutPage.jsx";
import { PortalPage } from "./pages/PortalPage.jsx";
import {
  OwnerDashboard,
  HealthcarePage,
  VetDashboard,
  ShelterDashboard,
  ShopDashboard,
  AdminDashboard,
  ProviderDashboard,
} from "./pages/DashboardPages.jsx";
import {
  ShelterAnimalsPage,
  ShelterApplicationsPage,
  VetPatientsPage,
  VetAppointmentsPage,
  ShopProductsPage,
  ShopBestSellersPage,
  ProviderBookingsPage,
  ProviderServicesPage,
  OwnerAppointmentsPage,
  OwnerAdoptionRequestsPage,
  OwnerServiceBookingsPage,
} from "./pages/WorkspacePages.jsx";
import { OwnerPetsPage } from "./pages/OwnerPetsPage.jsx";
import { MarketplaceCartPage } from "./pages/MarketplaceCartPage.jsx";
import { ProtectedRoute } from "./components/layout/ProtectedRoute.jsx";
import { Sidebar } from "./components/layout/Sidebar.jsx";
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}
const protect = (role, element) => (
  <ProtectedRoute roles={[role]}>{element}</ProtectedRoute>
);
export default function App() {
  const { pathname } = useLocation();
  const showSidebar = !pathname.startsWith("/auth/");
  return (
    <>
      <ScrollToTop />
      {showSidebar && <Sidebar />}
      <div key={pathname} className="route-transition">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/portals" element={<PortalPage />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/adoption" element={<AdoptionPage />} />
          <Route path="/adoption/checkout" element={<AdoptionCheckoutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/marketplace/cart" element={<MarketplaceCartPage />} />
          <Route path="/marketplace/checkout" element={<ShopCheckoutPage />} />
          <Route
            path="/owner/dashboard"
            element={protect("Pet Owner", <OwnerDashboard />)}
          />
          <Route
            path="/owner/pets"
            element={protect("Pet Owner", <OwnerPetsPage />)}
          />
          <Route
            path="/owner/healthcare"
            element={protect("Pet Owner", <HealthcarePage />)}
          />
          <Route
            path="/owner/appointments"
            element={protect("Pet Owner", <OwnerAppointmentsPage />)}
          />
          <Route
            path="/owner/adoption-requests"
            element={protect("Pet Owner", <OwnerAdoptionRequestsPage />)}
          />
          <Route
            path="/owner/service-bookings"
            element={protect("Pet Owner", <OwnerServiceBookingsPage />)}
          />
          <Route
            path="/veterinarian/dashboard"
            element={protect("Veterinarian", <VetDashboard />)}
          />
          <Route
            path="/veterinarian/patients"
            element={protect("Veterinarian", <VetPatientsPage />)}
          />
          <Route
            path="/veterinarian/appointments"
            element={protect("Veterinarian", <VetAppointmentsPage />)}
          />
          <Route
            path="/shelter/dashboard"
            element={protect("Shelter Staff", <ShelterDashboard />)}
          />
          <Route
            path="/shelter/animals"
            element={protect("Shelter Staff", <ShelterAnimalsPage />)}
          />
          <Route
            path="/shelter/applications"
            element={protect("Shelter Staff", <ShelterApplicationsPage />)}
          />
          <Route
            path="/shop/dashboard"
            element={protect("Pet Shop Owner", <ShopDashboard />)}
          />
          <Route
            path="/shop/products"
            element={protect("Pet Shop Owner", <ShopProductsPage />)}
          />
          <Route
            path="/shop/bestsellers"
            element={protect("Pet Shop Owner", <ShopBestSellersPage />)}
          />
          <Route
            path="/provider/dashboard"
            element={protect("Service Provider", <ProviderDashboard />)}
          />
          <Route
            path="/provider/bookings"
            element={protect("Service Provider", <ProviderBookingsPage />)}
          />
          <Route
            path="/provider/services"
            element={protect("Service Provider", <ProviderServicesPage />)}
          />
          <Route
            path="/admin/dashboard"
            element={protect("Administrator", <AdminDashboard />)}
          />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
    </>
  );
}
