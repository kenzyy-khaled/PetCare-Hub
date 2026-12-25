import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, UserRound, ChevronDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { NotificationsBell } from "./NotificationsBell.jsx";

const rolePaths = {
  "Pet Owner": "/owner/dashboard",
  Veterinarian: "/veterinarian/dashboard",
  "Shelter Staff": "/shelter/dashboard",
  "Pet Shop Owner": "/shop/dashboard",
  "Service Provider": "/provider/dashboard",
  Administrator: "/admin/dashboard",
};

export function AccountActions() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user)
    return (
      <div className="nav-actions">
        <Link className="nav-login" to="/auth/login">
          Log in
        </Link>
        <Link className="btn btn-small" to="/auth/register">
          Join PetCare Hub
        </Link>
      </div>
    );

  function signOut() {
    logout();
    setOpen(false);
    navigate("/", { replace: true });
  }

  return (
    <div className="account-actions-bar">
      <NotificationsBell />
      <div className="account-actions">
        <button
          className="account-trigger"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span className="account-avatar">
            {user.name?.charAt(0) || <UserRound size={17} />}
          </span>
          <span className="account-trigger-name">{user.name}</span>
          <ChevronDown size={15} />
        </button>
        {open && (
          <div className="account-menu">
            <div className="account-menu-user">
              <b>{user.name}</b>
              <small>{user.email}</small>
              <small>{user.role}</small>
            </div>
            <Link to={rolePaths[user.role] || "/"} onClick={() => setOpen(false)}>
              <UserRound size={16} /> Profile &amp; workspace
            </Link>
            <button onClick={signOut}>
              <LogOut size={16} /> Log out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
