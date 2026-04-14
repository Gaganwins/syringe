import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const nav = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/items', label: 'Items' },
  { to: '/parties', label: 'Parties' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/procurement', label: 'Procurement' },
  { to: '/production', label: 'Production' },
  { to: '/qa', label: 'QA release' },
  { to: '/audit', label: 'Audit log' },
];

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">Syringe Mfg</div>
        <nav>
          {nav.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="user-pill">
            {user?.email} · {user?.role}
          </span>
          <button type="button" className="btn ghost" onClick={logout}>
            Log out
          </button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
