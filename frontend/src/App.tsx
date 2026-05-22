import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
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

// Protect consumer routes
const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (!isSignedIn) return <Navigate to="/login" />;
  return children;
};

// Protect admin routes — redirect to home if not logged in as admin
const AdminRoute = ({ children }: { children: JSX.Element }) => {
  const { user, isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return <div className="flex justify-center items-center h-screen">Loading...</div>;
  if (!isSignedIn) return <Navigate to="/login" />;
  
  // Check if user has admin role in publicMetadata
  if (user?.publicMetadata?.role !== 'admin') {
    return <Navigate to="/" />; // Redirect non-admins to home
  }
  return children;
};

// Pages that should NOT show the Navbar (full-screen layouts)
const NO_NAVBAR_PATHS = ['/', '/login', '/register'];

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
          <Route path="/login/*" element={
            <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900 w-full absolute top-0 left-0">
              <SignIn routing="path" path="/login" signUpUrl="/register" forceRedirectUrl="/restaurants" />
            </div>
          } />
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
          <Route path="/admin/login" element={<Navigate to="/login" />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
