import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import Navbar from './components/Navbar';
import OrderChatbot from './components/OrderChatbot';
import Landing from './pages/Landing';
import Home from './pages/Home';
import Restaurant from './pages/Restaurant';
import Cart from './pages/Cart';
import OrderTracking from './pages/OrderTracking';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import { SignIn, SignUp, useUser, useAuth } from '@clerk/clerk-react';
import { useEffect } from 'react';
import { setGetToken } from './api/tokenStore';
import { useQuery } from '@tanstack/react-query';
import { api } from './api/axiosInstance';

// Protect consumer routes
const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (!isSignedIn) return <Navigate to="/login" />;
  return children;
};

// Protect admin routes without falling back into customer pages.
const AdminRoute = ({ children }: { children: JSX.Element }) => {
  const { user, isLoaded, isSignedIn } = useUser();
  const location = useLocation();
  const clerkIsAdmin = user?.publicMetadata?.role === 'admin';
  const { data: currentUser, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const res = await api.get('/users/me');
      return res.data.data;
    },
    enabled: Boolean(isSignedIn && !clerkIsAdmin),
    retry: false,
  });

  if (!isLoaded) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (!isSignedIn) return <Navigate to={`/admin/login?redirect_url=${encodeURIComponent(location.pathname)}`} />;
  if (!clerkIsAdmin && userLoading) return <div className="flex justify-center items-center h-screen">Checking admin access...</div>;
  
  if (!clerkIsAdmin && !currentUser?.is_admin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-card max-w-md w-full p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold">Admin access required</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            You are signed in, but this account is not marked as an admin yet.
          </p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Set Clerk publicMetadata.role to admin or set users.is_admin = TRUE for this email in PostgreSQL.
          </p>
        </div>
      </div>
    );
  }
  return children;
};

function LoginPage() {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect_url') || '/restaurants';

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 w-full absolute top-0 left-0">
      <SignIn routing="path" path="/login" signUpUrl="/register" forceRedirectUrl={redirectUrl} />
    </div>
  );
}

function AdminLoginPage() {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect_url') || '/admin/dashboard';

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 w-full absolute top-0 left-0">
      <SignIn
        routing="path"
        path="/admin/login"
        signUpUrl="/register"
        forceRedirectUrl={redirectUrl}
        fallbackRedirectUrl={redirectUrl}
      />
    </div>
  );
}

// Pages that should NOT show the Navbar (full-screen layouts)
const NO_NAVBAR_PATHS = ['/', '/login', '/register', '/admin/login'];

function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { isSignedIn } = useAuth();
  const isAdminDash = pathname.startsWith('/admin/dashboard');
  const hideNav = NO_NAVBAR_PATHS.includes(pathname) || isAdminDash;
  const showChatbot = Boolean(isSignedIn && !hideNav && !pathname.startsWith('/admin'));

  return (
    <div className="min-h-screen">
      {!hideNav && <Navbar />}
      <main className={hideNav ? '' : 'container mx-auto px-4 py-8 relative z-10 pt-24'}>
        {children}
      </main>
      {showChatbot && <OrderChatbot />}
    </div>
  );
}

// Initializes the shared tokenStore so axiosInstance can attach Clerk JWT
function ClerkTokenProvider() {
  const { getToken } = useAuth();
  useEffect(() => {
    setGetToken(getToken);
  }, [getToken]);
  return null;
}

function App() {
  return (
    <Router>
      <ClerkTokenProvider />
      <Layout>
        <Routes>
          {/* ── Consumer routes ── */}
          <Route path="/" element={<Landing />} />
          <Route path="/restaurants" element={<Home />} />
          <Route path="/login/*" element={<LoginPage />} />
          <Route path="/register/*" element={
            <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 w-full absolute top-0 left-0">
              <SignUp routing="path" path="/register" signInUrl="/login" forceRedirectUrl="/restaurants" />
            </div>
          } />
          <Route path="/restaurant/:id" element={<Restaurant />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/track/:id" element={<OrderTracking />} />
          <Route path="/profile" element={
            <ProtectedRoute><Profile /></ProtectedRoute>
          } />

          {/* ── Admin routes ── */}
          <Route path="/admin/login/*" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={
            <AdminRoute>
              <div className="container mx-auto px-4 py-8 pt-24">
                <Dashboard />
              </div>
            </AdminRoute>
          } />

          {/* Legacy redirects */}
          <Route path="/dashboard" element={<Navigate to="/admin/dashboard" />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
