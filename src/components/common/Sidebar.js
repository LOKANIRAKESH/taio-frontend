import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  FiHome, FiUser, FiShoppingBag, FiDollarSign, 
  FiStar, FiSettings, FiUsers, FiBarChart, 
  FiPackage, FiMessageCircle, FiHeart, FiBell, FiCalendar, FiTrendingUp
} from 'react-icons/fi';

const Sidebar = ({ user }) => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const customerMenu = [
    { path: '/customer/dashboard', label: 'Dashboard', icon: FiHome },
    { path: '/customer/tailors', label: 'Find Tailors', icon: FiUser },
    { path: '/customer/orders', label: 'My Orders', icon: FiPackage },
    { path: '/customer/measurements', label: 'Measurements', icon: FiSettings },
    { path: '/customer/payments', label: 'Payments', icon: FiDollarSign },
    { path: '/customer/reviews', label: 'Reviews', icon: FiStar },
    { path: '/customer/loyalty', label: 'Loyalty & Rewards', icon: FiHeart },
    { path: '/customer/notifications', label: 'Notifications', icon: FiBell },
    { path: '/chat', label: 'Messages', icon: FiMessageCircle },
  ];

  const tailorMenu = [
    { path: '/tailor/dashboard', label: 'Dashboard', icon: FiHome },
    { path: '/tailor/analytics', label: 'Analytics', icon: FiBarChart },
    { path: '/tailor/calendar', label: 'Calendar', icon: FiCalendar },
    { path: '/tailor/finances', label: 'Finances', icon: FiDollarSign },
    { path: '/tailor/clients', label: 'Clients', icon: FiUsers },
    { path: '/tailor/profile', label: 'Profile', icon: FiUser },
    { path: '/tailor/services', label: 'Services', icon: FiShoppingBag },
    { path: '/tailor/orders', label: 'Orders', icon: FiPackage },
    { path: '/tailor/earnings', label: 'Earnings', icon: FiTrendingUp },
    { path: '/chat', label: 'Messages', icon: FiMessageCircle },
  ];

  const adminMenu = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: FiHome },
    { path: '/admin/users', label: 'Users', icon: FiUsers },
    { path: '/admin/tailors', label: 'Tailors', icon: FiUser },
    { path: '/admin/orders', label: 'Orders', icon: FiPackage },
    { path: '/admin/payments', label: 'Payments', icon: FiDollarSign },
    { path: '/admin/reviews', label: 'Reviews', icon: FiStar },
    { path: '/admin/analytics', label: 'Analytics', icon: FiBarChart },
    { path: '/chat', label: 'Messages', icon: FiMessageCircle },
  ];

  const menu = user?.role === 'customer' ? customerMenu : 
               user?.role === 'tailor' ? tailorMenu : 
               user?.role === 'admin' ? adminMenu : [];

  return (
    <aside className="w-64 bg-white border-r-2 border-black min-h-screen fixed left-0 top-0 pt-20">
      <nav className="p-4">
        <ul className="space-y-2">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors border-2 ${
                    isActive(item.path)
                      ? 'bg-black text-white border-black'
                      : 'text-black border-transparent hover:border-black hover:bg-gray-100'
                  }`}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;


