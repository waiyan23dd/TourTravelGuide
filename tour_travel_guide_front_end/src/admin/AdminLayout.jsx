import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser as clearUser } from "../reducers/UserSlice";
import { logoutUser } from "../api/authAPI";
import { selectUser } from "../selectors/UserSelector";
import "./admin.css";

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const user =
    useSelector(selectUser) ||
    JSON.parse(localStorage.getItem("user") || "null");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const logout = () => {
    logoutUser();
    dispatch(clearUser());
    navigate("/", { replace: true });
  };
  return (
    <div className="admin-app">
      <aside className={`sidebar ${menuOpen ? "show" : ""}`}>
        <NavLink className="side-brand" to="/admin">
          <span className="brand-mark small-mark">
            <i className="fa-solid fa-compass" />
          </span>
          <span>
            TOTrip <small>ADMIN PANEL</small>
          </span>
        </NavLink>
        <div className="side-label">MAIN MENU</div>
        <NavLink
          end
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-table-cells-large" />
          Dashboard
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/destinations"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-location-dot" />
          Destinations
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/categories"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-tags" />
          Categories
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/events"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-calendar-days" />
          Events
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/transportation"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-train" />
          Transportation
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/regions"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-map" />
          Regions
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/locations"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-map-location-dot" />
          Locations
        </NavLink>

        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/hotels"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-hotel" />
          Hotels
        </NavLink>
        <NavLink
          className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}
          to="/admin/bookings"
          onClick={() => setMenuOpen(false)}
        >
          <i className="fa-solid fa-calendar-check" />
          Bookings
        </NavLink>

        <button className="side-link side-logout" onClick={logout}>
          <i className="fa-solid fa-right-from-bracket" />
          Sign out
        </button>
        <div className="sidebar-bottom">
          <div className="sidebar-avatar">
            <i className="fa-solid fa-user" />
          </div>
          <div>
            <strong>
              {user?.first_name || user?.username || "Administrator"}
            </strong>
            <small>Administrator</small>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button
            className="btn btn-light d-lg-none"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <i className="fa-solid fa-bars fs-5" />
          </button>
          <div>
            <div className="eyebrow">TOTRIP MANAGEMENT</div>
            <h1 className="page-heading">Administration</h1>
          </div>
          <span className="admin-chip ms-auto">
            <i className="fa-solid fa-shield-halved me-1" />
            ADMIN ACCESS
          </span>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
