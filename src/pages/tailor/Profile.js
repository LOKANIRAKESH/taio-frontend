import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import api from '../../config/axios';
import toast from 'react-hot-toast';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiPackage, FiArrowRight } from 'react-icons/fi';

const TailorProfile = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [formData, setFormData] = useState({
    businessName: '',
    description: '',
    specialties: [],
    location: {}
  });
  const [loading, setLoading] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);
  const [orderStats, setOrderStats] = useState(null);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
    fetchOrders();
  }, []);

  // Listen for new orders to refresh profile page in real-time
  useEffect(() => {
    if (!socket) return;

    const handleNewOrder = (orderData) => {
      toast.success(`New order received: #${orderData.orderNumber}`, {
        duration: 5000,
      });
      // Refresh orders and stats to show new order
      fetchOrders();
    };

    socket.on('new-order', handleNewOrder);

    return () => {
      socket.off('new-order', handleNewOrder);
    };
  }, [socket]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get('/tailors/profile');
      const tailor = response.data.tailor;
      setFormData({
        businessName: tailor.businessName || '',
        description: tailor.description || '',
        specialties: tailor.specialties || [],
        location: tailor.location || {}
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await api.get('/tailors/orders', { params: { limit: 5 } });
      setRecentOrders(response.data.orders || []);
      
      // Get order stats from dashboard endpoint
      try {
        const statsResponse = await api.get('/tailors/dashboard');
        setOrderStats(statsResponse.data.stats);
      } catch (statsError) {
        console.error('Failed to fetch order stats:', statsError);
        // Continue without stats - don't block the UI
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      const errorMessage = error.response?.data?.message || 'Failed to load orders';
      toast.error(errorMessage);
      // Set empty arrays to prevent UI errors
      setRecentOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.put('/tailors/profile', formData);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Profile Settings</h1>
          
          {/* Order Management Section */}
          <div className="card mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <FiPackage className="text-2xl text-black" />
                <h2 className="text-xl font-semibold">Order Management</h2>
              </div>
              <Link 
                to="/tailor/orders" 
                className="btn-primary flex items-center gap-2"
              >
                Manage Orders
                <FiArrowRight />
              </Link>
            </div>
            
            {/* Order Stats */}
            {orderStats && (
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">New Orders</p>
                  <p className="text-2xl font-bold text-black">{orderStats.newOrders || 0}</p>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Active Orders</p>
                  <p className="text-2xl font-bold text-black">{orderStats.activeOrders || 0}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Total Earnings</p>
                  <p className="text-2xl font-bold text-black">${orderStats.totalEarnings?.toLocaleString() || 0}</p>
                </div>
              </div>
            )}

            {/* Recent Orders */}
            <div>
              <h3 className="text-lg font-medium mb-3">Recent Orders</h3>
              {ordersLoading ? (
                <p className="text-gray-500 text-center py-4">Loading orders...</p>
              ) : recentOrders.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No orders yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-white">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {recentOrders.map((order) => (
                        <tr key={order._id}>
                          <td className="px-4 py-3 text-sm">{order.orderNumber}</td>
                          <td className="px-4 py-3 text-sm">{order.customerId?.name || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm">{order.serviceId?.name || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm">${order.pricing?.totalAmount || 0}</td>
                          <td className="px-4 py-3">
                            <span className={`badge badge-${
                              order.status === 'delivered' ? 'success' :
                              order.status === 'cancelled' ? 'danger' :
                              'warning'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <Link 
                              to="/tailor/orders" 
                              className="text-black hover:text-black text-sm font-medium"
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Profile Settings Form */}
          <form onSubmit={handleSubmit} className="card space-y-6">
            <h2 className="text-xl font-semibold mb-4">Profile Information</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business Name
              </label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                className="input-field"
                rows="4"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
};

export default TailorProfile;


