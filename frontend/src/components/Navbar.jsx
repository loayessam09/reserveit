import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VISITOR_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/tables', label: 'Tables' },
];

const CUSTOMER_LINKS = [
  ...VISITOR_LINKS,
  { to: '/book', label: 'Book a table' },
  { to: '/my-reservations', label: 'My bookings' },
];

const ADMIN_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/admin', label: 'Bookings', end: true },
  { to: '/admin/tables', label: 'Manage tables' },
];

export default function Navbar() {
  const { user, isLoggedIn, isAdmin, checking, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const links = isAdmin ? ADMIN_LINKS : isLoggedIn ? CUSTOMER_LINKS : VISITOR_LINKS;

  function closeMenu() {
    setOpen(false);
  }

  function handleLogout() {
    closeMenu();
    navigate('/');
    logout().catch(() => {});
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand__mark" aria-hidden="true" />
          ReserveIt
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-expanded={open}
          aria-controls="main-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close ✕' : 'Menu ☰'}
        </button>

        <nav id="main-menu" className={open ? 'navbar__menu is-open' : 'navbar__menu'} aria-label="Main">
          <ul className="navbar__links">
            {links.map((link, index) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className="navbar__link" onClick={closeMenu}>
                  <span className="navbar__num">{String(index + 1).padStart(2, '0')}</span>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {!checking && (
            <div className="navbar__account">
              {isLoggedIn ? (
                <>
                  <span className="navbar__user">
                    <span className="dot" aria-hidden="true">
                      ●
                    </span>
                    <strong>{user.name.split(' ')[0]}</strong> · {user.role}
                  </span>
                  <button type="button" className="btn btn--small" onClick={handleLogout}>
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <NavLink to="/login" className="navbar__link" onClick={closeMenu}>
                    Log in
                  </NavLink>
                  <Link to="/register" className="btn btn--primary btn--small" onClick={closeMenu}>
                    Register
                  </Link>
                </>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
