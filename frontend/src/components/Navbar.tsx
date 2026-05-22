import { Link } from 'react-router-dom';
import { Pizza, Sun, Moon } from 'lucide-react';
import { useThemeStore } from '../store/themeStore';
import { UserButton, useUser } from '@clerk/clerk-react';

export default function Navbar() {
  const { isDark, toggleTheme } = useThemeStore();
  const { user, isSignedIn } = useUser();

  return (
    <nav className="glass-card sticky top-0 z-50 mb-8 mt-4 mx-4 sm:mx-6 lg:mx-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Left: User info (if logged in) OR Logo */}
          {isSignedIn && user ? (
            <div className="flex items-center space-x-3">
              <div className="hidden sm:block">
                <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>{user.fullName}</p>
                <p className="text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>{user.primaryEmailAddress?.emailAddress}</p>
              </div>
            </div>
          ) : (
            <Link to="/" className="flex items-center space-x-2">
              <Pizza className="w-8 h-8 text-[#d97706]" />
              <span className="font-bold text-xl tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Crave<span className="text-[#d97706]">Bite</span>
              </span>
            </Link>
          )}

          {/* Right: Nav actions */}
          <div className="flex items-center space-x-4">
            {isSignedIn ? (
              <UserButton 
                afterSignOutUrl="/" 
              />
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
