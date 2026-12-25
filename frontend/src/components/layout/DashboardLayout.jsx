import { Link } from "react-router-dom";
import { AccountActions } from "./AccountActions.jsx";
import { Footer } from "./Footer.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
export function DashboardLayout({ title, subtitle, children }) {
  const { user } = useAuth();
  return (
    <div className="app-content">
      <header className="container">
        <nav className="site-nav">
          <Link to="/" className="brand">
            PetCare Hub<span>.</span>
          </Link>
          <div className="account-header">
            <span className="pill">{user?.role} workspace</span>
            <AccountActions />
          </div>
        </nav>
      </header>
      <main className="dashboard-main">
        <div className="dash-top">
          <div>
            <span className="eyebrow">PetCare Hub / MY WORKSPACE</span>
            <h1>{title}</h1>
            <p className="muted">{subtitle}</p>
          </div>
          <span className="pill">Live API · PostgreSQL</span>
        </div>
        {children}
      </main>
      <Footer />
    </div>
  );
}
