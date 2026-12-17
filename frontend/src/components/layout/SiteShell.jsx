import { Navbar } from "./Navbar.jsx";
import { Footer } from "./Footer.jsx";

export function SiteShell({ children }) {
  return (
    <div className="app-content">
      <Navbar />
      {children}
      <Footer />
    </div>
  );
}
