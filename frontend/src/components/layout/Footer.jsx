import { Link } from "react-router-dom";
import { Instagram, Facebook, Mail, Phone } from "lucide-react";
export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="container footer-grid">
        <div>
          <div className="brand">
            PetCare Hub<span>.</span>
          </div>
          <p>Happy pets, healthier lives.</p>
        </div>
        <div>
          <b>Explore</b>
          <p>
            <Link to="/services">Services</Link>
            <Link to="/adoption">Adoption</Link>
            <Link to="/marketplace">Marketplace</Link>
          </p>
        </div>
        <div className="footer-contact">
          <b>Contact us</b>
          <a href="mailto:hello@petcarehub.demo">
            <Mail size={16} /> hello@petcarehub.demo
          </a>
          <a href="tel:+201000000000">
            <Phone size={16} /> +20 100 000 0000
          </a>
          <div className="footer-social">
            <a
              href="https://instagram.com/petcarehub.demo"
              aria-label="Instagram"
            >
              <Instagram size={17} />
              <span>@petcarehub.demo</span>
            </a>
            <a
              href="https://facebook.com/petcarehub.demo"
              aria-label="Facebook"
            >
              <Facebook size={17} />
              <span>PetCare Hub</span>
            </a>
          </div>
        </div>
        <small className="footer-copy">
          © {new Date().getFullYear()} PetCare Hub. Made with ♥ for pets.
        </small>
      </div>
    </footer>
  );
}
