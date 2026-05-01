import { Link, Outlet } from 'react-router-dom';

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/projects" className="brand">
          Studious
        </Link>
        <span className="tagline">A simpler ticketing system</span>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
