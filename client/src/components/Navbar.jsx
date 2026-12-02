import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from './ProtectedRoute';

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-pine-tint text-pine-dark' : 'text-ink/70 hover:text-ink'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-ink/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-4 text-lg font-extrabold tracking-tight text-pine">CareerHub</Link>
        <nav className="flex flex-1 flex-wrap items-center gap-1" aria-label="Main">
          <NavLink to="/" end className={linkClass}>Find jobs</NavLink>
          {user && <NavLink to={homeFor(user.role)} className={linkClass}>Dashboard</NavLink>}
          {user && <NavLink to="/analytics" className={linkClass}>Analytics</NavLink>}
          {user?.role === 'seeker' && <NavLink to="/profile" className={linkClass}>Profile &amp; resume</NavLink>}
          {user?.role === 'recruiter' && <NavLink to="/recruiter/jobs/new" className={linkClass}>Post a job</NavLink>}
        </nav>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink/70 sm:inline">{user.name} · {user.role}</span>
            <button className="btn-ghost" onClick={() => { logout(); navigate('/'); }}>Log out</button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost">Log in</Link>
            <Link to="/register" className="btn-primary">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}
