import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import RequireAuth from './components/RequireAuth';
import Home from './pages/Home';
import Tables from './pages/Tables';
import Login from './pages/Login';
import Register from './pages/Register';
import BookTable from './pages/BookTable';
import MyReservations from './pages/MyReservations';
import AdminDashboard from './pages/AdminDashboard';
import ManageTables from './pages/ManageTables';
import NotFound from './pages/NotFound';

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app">
      <Navbar />

      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tables" element={<Tables />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/book"
            element={
              <RequireAuth customerOnly>
                <BookTable />
              </RequireAuth>
            }
          />
          <Route
            path="/my-reservations"
            element={
              <RequireAuth customerOnly>
                <MyReservations />
              </RequireAuth>
            }
          />

          <Route
            path="/admin"
            element={
              <RequireAuth adminOnly>
                <AdminDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/tables"
            element={
              <RequireAuth adminOnly>
                <ManageTables />
              </RequireAuth>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container footer__inner">
          <span>
            <span className="brand__mark" aria-hidden="true" /> ReserveIt
          </span>
          <span>Table reservations · One restaurant</span>
        </div>
      </footer>
    </div>
  );
}
