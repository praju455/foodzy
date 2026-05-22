import { Link, NavLink } from 'react-router-dom';
import { Pizza, Sun, Moon, UserRound } from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import { UserButton, useUser } from '@clerk/clerk-react';

export default function Navbar() {
  const { isDark, toggleTheme } = useThemeStore();
  const { user, isSignedIn } = useUser();

  return (
    <nav className="glass-card sticky top-0 z-50 mb-8 mt-4 mx-4 sm:mx-6 lg:mx-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          <Link to={isSignedIn ? '/restaurants' : '/'} className="flex items-center space-x-2">
            <Pizza className="w-8 h-8" style={{ color: 'var(--accent)' }} />
            <span className="font-bold text-xl tracking-tight hidden sm:inline" style={{ color: 'var(--text-primary)' }}>
              Crave<span style={{ color: 'var(--accent)' }}>Bite</span>
            </span>
          </Link>

          {isSignedIn && user && (
            <div className="hidden md:flex items-center gap-2">
              <NavLink
                to="/restaurants"
                className="px-3 py-2 rounded-full text-sm font-medium"
                style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' })}
              >
                Restaurants
              </NavLink>
              <NavLink
                to="/profile"
                className="px-3 py-2 rounded-full text-sm font-medium flex items-center gap-1.5"
                style={({ isActive }) => ({ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' })}
              >
                <UserRound className="w-4 h-4" />
                Profile
              </NavLink>
            </div>
          )}

          {/* Right: Nav actions */}
          <div className="flex items-center space-x-4">
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <div className="hidden lg:block text-right">
                  <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>{user?.fullName}</p>
                  <p className="text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>{user?.primaryEmailAddress?.emailAddress}</p>
                </div>
                <UserButton afterSignOutUrl="/" />
              </div>
            ) : (
              <Link to="/login"
                className="transition-colors flex items-center space-x-1 text-sm font-medium hover:text-[#d97706]"
                style={{ color: 'var(--text-secondary)' }}>
                <span>Login</span>
              </Link>
            )}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex items-center justify-center w-9 h-9 rounded-full transition-all duration-300 hover:scale-110"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', color: isDark ? '#facc15' : '#d97706' }}>
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link to="/cart"
              className="bg-[#d97706] text-white px-4 py-2 rounded-full font-medium hover:bg-[#f59e0b] transition-colors"
              style={{ boxShadow: '0 0 15px var(--accent-shadow)' }}>
              Cart
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
