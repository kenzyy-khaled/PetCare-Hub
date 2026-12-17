import { Link } from "react-router-dom";
import { PawPrint } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { AccountActions } from "./AccountActions.jsx";
export function Navbar() {
  const { user } = useAuth();
  return (
    <header className="container">
      <nav className="site-nav">
        <Link to="/" className="brand">
          <PawPrint
            size={27}
            style={{ display: "inline", verticalAlign: "-3px" }}
          />{" "}
          PetCare Hub<span>.</span>
        </Link>
        {(!user || user.role === "Pet Owner") && (
          <div className="nav-links">
            <Link to="/adoption">Adopt</Link>
            <Link to="/services">Services</Link>
            <Link to="/marketplace">Marketplace</Link>
            <a href="/#about">About</a>
            <a href="/#contact">Contact</a>
          </div>
        )}
        <AccountActions />
      </nav>
    </header>
  );
}
