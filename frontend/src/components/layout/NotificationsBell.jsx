import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { notificationsApi } from "../../services/api.js";

export function NotificationsBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user?.token) return;
    try {
      setLoading(true);
      const data = await notificationsApi.list();
      setItems(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Keep UI usable if notification poll fails transiently
    } finally {
      setLoading(false);
    }
  }, [user?.token]);

  useEffect(() => {
    load();
  }, [load, pathname]);

  if (!user) return null;

  async function handleRead(n) {
    try {
      if (!n.isRead) {
        await notificationsApi.markRead(n.id);
        setItems((prev) =>
          prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      if (n.link) {
        setOpen(false);
        navigate(n.link);
      }
    } catch {
      // ignore
    }
  }

  async function handleReadAll() {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  async function handleDelete(e, id, wasUnread) {
    e.stopPropagation();
    try {
      await notificationsApi.remove(id);
      setItems((prev) => prev.filter((x) => x.id !== id));
      if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  }

  return (
    <div className="notif-wrap">
      <button
        type="button"
        className="notif-trigger"
        aria-label="Notifications"
        title="Notifications"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) load();
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
      </button>
      {open && (
        <div className="notif-menu">
          <div className="notif-menu-head">
            <b>Notifications ({unreadCount} unread)</b>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-link-btn"
                onClick={handleReadAll}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div className="notif-menu-list">
            {loading && !items.length ? (
              <p className="muted notif-empty">Loading notifications...</p>
            ) : items.length ? (
              items.map((n) => (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  className={"notif-item " + (n.isRead ? "read" : "unread")}
                  onClick={() => handleRead(n)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleRead(n);
                  }}
                >
                  <div className="notif-item-body">
                    <b>{n.title}</b>
                    <p>{n.message}</p>
                    <small>
                      {new Date(n.createdAt).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="notif-del-btn"
                    aria-label="Delete notification"
                    onClick={(e) => handleDelete(e, n.id, !n.isRead)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            ) : (
              <p className="muted notif-empty">No notifications yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
