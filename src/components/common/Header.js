import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FiMenu, FiX, FiBell, FiUser, FiLogOut, FiShoppingBag } from 'react-icons/fi';
import NotificationDropdown from './NotificationDropdown';
import NotificationButton from './NotificationButton';

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getDashboardLink = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'customer':
        return '/customer/dashboard';
      case 'tailor':
        return '/tailor/dashboard';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/';
    }
  };

  return (
    <header className="bg-white border-b-2 border-black sticky top-0 z-50">
      <nav className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <FiShoppingBag className="text-black text-2xl" />
            <span className="text-2xl font-bold text-black">Taio App</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {user ? (
              <>
                <Link to={getDashboardLink()} className="text-black hover:underline font-medium">
                  Dashboard
                </Link>
                {user.role === 'customer' && (
                  <Link to="/customer/tailors" className="text-black hover:underline font-medium">
                    Find Tailors
                  </Link>
                )}
                <Link to="/profile" className="text-black hover:underline font-medium flex items-center space-x-1">
                  <FiUser />
                  <span>Profile</span>
                </Link>
                <div className="relative">
                  <NotificationButton 
                    onClick={() => setNotificationOpen(!notificationOpen)}
                    isOpen={notificationOpen}
                  />
                  {notificationOpen && (
                    <NotificationDropdown onClose={() => setNotificationOpen(false)} />
                  )}
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-black hover:underline font-medium"
                >
                  <FiLogOut />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-black hover:underline font-medium">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-black"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 space-y-4 pb-4 border-t-2 border-black pt-4">
            {user ? (
              <>
                <Link to={getDashboardLink()} className="block text-black hover:underline font-medium">
                  Dashboard
                </Link>
                {user.role === 'customer' && (
                  <Link to="/customer/tailors" className="block text-black hover:underline font-medium">
                    Find Tailors
                  </Link>
                )}
                <Link to="/profile" className="block text-black hover:underline font-medium">
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="block text-black hover:underline font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="block text-black hover:underline font-medium">
                  Login
                </Link>
                <Link to="/register" className="block btn-primary text-center">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;


