import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import PaymentBanner from './components/payment/PaymentBanner';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Common Pages
import Home from './pages/Home';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

// Customer Pages
import CustomerDashboard from './pages/customer/Dashboard';
import TailorDiscovery from './pages/customer/TailorDiscovery';
import TailorDetails from './pages/customer/TailorDetails';
import PlaceOrder from './pages/customer/PlaceOrder';
import OrderTracking from './pages/customer/OrderTracking';
import OrderHistory from './pages/customer/OrderHistory';
import Payments from './pages/customer/Payments';
import Reviews from './pages/customer/Reviews';
import OrderReview from './pages/customer/OrderReview';
import Measurements from './pages/customer/Measurements';
import Loyalty from './pages/customer/Loyalty';
import NotificationSettings from './pages/customer/NotificationSettings';
import CustomerOrderTimeline from './pages/customer/OrderTimeline';

// Tailor Pages
import TailorDashboard from './pages/tailor/Dashboard';
import TailorProfile from './pages/tailor/Profile';
import ManageServices from './pages/tailor/ManageServices';
import Analytics from './pages/tailor/Analytics';
import Calendar from './pages/tailor/Calendar';
import Finances from './pages/tailor/Finances';
import Clients from './pages/tailor/Clients';
import TailorOrders from './pages/tailor/Orders';
import Earnings from './pages/tailor/Earnings';
import TailorOrderTimeline from './pages/tailor/OrderTimeline';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminTailors from './pages/admin/Tailors';
import AdminOrders from './pages/admin/Orders';
import AdminPayments from './pages/admin/Payments';
import AdminAnalytics from './pages/admin/Analytics';
import AdminReviews from './pages/admin/Reviews';

// Protected Route Component
import ProtectedRoute from './components/common/ProtectedRoute';
import Chat from './pages/Chat';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <PaymentBanner />
          <Toaster position="top-right" />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Protected Routes - Customer */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/tailors"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <TailorDiscovery />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/tailors/:id"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <TailorDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/orders/new"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <PlaceOrder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/orders/:id/review"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <OrderReview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/orders/:id"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <OrderTracking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/orders/:id/timeline"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <CustomerOrderTimeline />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/orders"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <OrderHistory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/payments"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Payments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/reviews"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Reviews />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/measurements"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Measurements />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/loyalty"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <Loyalty />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/notifications"
              element={
                <ProtectedRoute allowedRoles={['customer', 'admin']}>
                  <NotificationSettings />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Tailor */}
            <Route
              path="/tailor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <TailorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/analytics"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/calendar"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <Calendar />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/finances"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <Finances />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/clients"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <Clients />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/profile"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <TailorProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/services"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <ManageServices />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/orders"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <TailorOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/orders/:id/timeline"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <TailorOrderTimeline />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tailor/earnings"
              element={
                <ProtectedRoute allowedRoles={['tailor', 'admin']}>
                  <Earnings />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Admin */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminUsers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/tailors"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminTailors />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPayments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminReviews />
                </ProtectedRoute>
              }
            />

            {/* Profile - All Users */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Chat - All Authenticated Users */}
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <Chat />
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;

