import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiPackage, FiDollarSign, FiStar, FiAlertCircle, FiCreditCard } from 'react-icons/fi';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import toast from 'react-hot-toast';

const TailorDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      const response = await api.get('/tailors/dashboard');
      setStats(response.data.stats);
      setRecentOrders(response.data.recentOrders || []);
      setPendingPayments(response.data.pendingPayments || []);
      console.log('Dashboard data refreshed:', {
        newOrders: response.data.stats?.newOrders,
        recentOrdersCount: response.data.recentOrders?.length
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Listen for new orders to refresh dashboard in real-time
  useEffect(() => {
    if (!socket) {
      console.log('Socket not available for dashboard updates');
      return;
    }

    const handleNewOrder = (orderData) => {
      console.log('New order received in dashboard:', orderData);
      
      // Show enhanced notification
      const notificationMessage = `🎉 New Order Received!\n\nOrder #: ${orderData.orderNumber}\nCustomer: ${orderData.customerName}\nService: ${orderData.serviceName}\nAmount: $${orderData.amount?.toFixed(2) || '0.00'}`;
      
      toast.success(notificationMessage, {
        duration: 6000,
        style: {
          whiteSpace: 'pre-line',
        },
      });
      
      // Refresh dashboard data immediately to show new order
      // Add small delay to ensure backend has saved the order
      setTimeout(() => {
        fetchDashboardData();
      }, 500);
    };

    const handleOrderStatusChange = () => {
      console.log('Order status changed, refreshing dashboard');
      // Refresh dashboard when order status changes
      fetchDashboardData();
    };

    const handleNewNotification = (notification) => {
      if (notification.type === 'order') {
        console.log('Order notification received, refreshing dashboard');
        // Refresh dashboard when order notification is received
        fetchDashboardData();
      }
    };

    const handlePaymentReceived = (data) => {
      console.log('Payment received in TailorDashboard:', data);
      
      // Remove from pending payments
      setPendingPayments(prev => prev.filter(p => p._id !== data.paymentId));
      
      // Update earnings immediately if finance data is available
      if (data.tailorEarnings) {
        setEarnings(prevEarnings => {
          // Add new payment to earnings list
          return [
            {
              _id: data.paymentId,
              amount: data.amount,
              orderId: data.orderId,
              orderNumber: data.orderNumber,
              createdAt: new Date(),
              status: 'completed'
            },
            ...prevEarnings
          ];
        });
        
        // Update stats with new total earnings
        setStats(prevStats => ({
          ...prevStats,
          totalEarnings: data.tailorEarnings.newTotal || ((prevStats?.totalEarnings || 0) + data.amount)
        }));
      }
      
      // Update order status if payment completed
      if (data.orderCompleted || data.orderStatus === 'delivered') {
        setRecentOrders(prevOrders => 
          prevOrders.map(order => {
            if (order._id === data.orderId || order._id === data.orderId?._id) {
              return {
                ...order,
                status: 'delivered'
              };
            }
            return order;
          })
        );
        
        toast.success(`💰 Payment of $${data.amount?.toFixed(2) || '0.00'} received! Order #${data.orderNumber || ''} completed.`, {
          duration: 6000,
          icon: '🎉',
        });
      } else {
        toast.success(`💰 Payment of $${data.amount?.toFixed(2) || '0.00'} received!`, {
          duration: 4000,
        });
      }
      
      // Refresh dashboard to update all stats
      setTimeout(() => {
        fetchDashboardData();
        // Reload earnings when payment is received
        api.get('/tailors/earnings')
          .then(res => {
            const payments = res.data?.earnings?.payments || [];
            setEarnings(payments);
          })
          .catch(e => console.error('Failed to reload earnings:', e));
      }, 500);
    };

    const handlePendingPaymentCreated = (data) => {
      console.log('Pending payment created in TailorDashboard:', data);
      
      // Fetch dashboard to get updated pending payments
      setTimeout(() => {
        fetchDashboardData();
      }, 500);
      
      toast.info(`Pending payment of $${data.amount?.toFixed(2) || '0.00'} created for Order #${data.orderNumber || ''}`, {
        duration: 5000,
        icon: '💳',
      });
    };

    const handleOrderCompleted = (data) => {
      console.log('Order completed in TailorDashboard:', data);
      
      // Update order status to delivered
      setRecentOrders(prevOrders => 
        prevOrders.map(order => {
          if (order._id === data.orderId || order._id === data.orderId?._id) {
            return {
              ...order,
              status: 'delivered'
            };
          }
          return order;
        })
      );
      
      // Refresh dashboard
      fetchDashboardData();
      
      toast.success(`🎉 Order #${data.orderNumber || ''} completed! Total earnings: $${data.totalEarnings?.toLocaleString() || '0.00'}`, {
        duration: 6000,
      });
    };

    const handleNewReview = (data) => {
      console.log('New review received in TailorDashboard:', data);
      
      // Update stats with new rating
      if (stats && data.tailorRating) {
        setStats(prevStats => ({
          ...prevStats,
          averageRating: data.tailorRating.newAverage,
          totalReviews: data.tailorRating.newCount
        }));
      }
      
      // Refresh dashboard to get updated rating
      fetchDashboardData();
      
      // Show notification
      toast.success(`⭐ New Review Received!\n\nRating: ${data.rating}/5 stars\nFrom: ${data.customerName}\nOrder: #${data.orderNumber}\n\nYour average rating: ${data.tailorRating.newAverage.toFixed(1)}/5`, {
        duration: 8000,
        icon: '⭐',
        style: {
          whiteSpace: 'pre-line',
        },
      });
    };

    const handleRatingUpdated = (data) => {
      console.log('Rating updated in TailorDashboard:', data);
      
      // Update stats with new rating
      if (stats && data.rating) {
        setStats(prevStats => ({
          ...prevStats,
          averageRating: data.rating.average,
          totalReviews: data.rating.count
        }));
      }
      
      // Refresh dashboard to get updated rating
      fetchDashboardData();
    };

    socket.on('new-order', handleNewOrder);
    socket.on('order-status-changed', handleOrderStatusChange);
    socket.on('order-cancelled', () => {
      // Refresh on cancellation to reflect counts and lists
      fetchDashboardData();
      toast('An order was cancelled', { icon: '⚠️' });
    });
    socket.on('new-notification', handleNewNotification);
    socket.on('payment-received', handlePaymentReceived);
    socket.on('pending-payment-created', handlePendingPaymentCreated);
    socket.on('order-completed', handleOrderCompleted);
    socket.on('finance-updated', handlePaymentReceived); // Also listen to finance-updated
    socket.on('new-review', handleNewReview);
    socket.on('rating-updated', handleRatingUpdated);

    return () => {
      socket.off('new-order', handleNewOrder);
      socket.off('order-status-changed', handleOrderStatusChange);
      socket.off('order-cancelled');
      socket.off('new-notification', handleNewNotification);
      socket.off('payment-received', handlePaymentReceived);
      socket.off('pending-payment-created', handlePendingPaymentCreated);
      socket.off('order-completed', handleOrderCompleted);
      socket.off('finance-updated', handlePaymentReceived);
      socket.off('new-review', handleNewReview);
      socket.off('rating-updated', handleRatingUpdated);
    };
  }, [socket, fetchDashboardData]);

  const [earnings, setEarnings] = useState([]);
  useEffect(() => {
    const loadEarnings = async () => {
      try {
        const res = await api.get('/tailors/earnings');
        const payments = res.data?.earnings?.payments || [];
        setEarnings(payments);
      } catch (e) {
        // ignore for now
      }
    };
    loadEarnings();
  }, []);

  const ordersByDate = useMemo(() => {
    const map = new Map();
    (recentOrders || []).forEach(o => {
      const d = new Date(o.createdAt).toISOString().slice(0,10);
      const val = map.get(d) || { date: d, orders: 0 };
      val.orders += 1;
      map.set(d, val);
    });
    return Array.from(map.values()).sort((a,b) => a.date.localeCompare(b.date));
  }, [recentOrders]);

  const earningsByDate = useMemo(() => {
    const map = new Map();
    (earnings || []).forEach(p => {
      const d = new Date(p.createdAt).toISOString().slice(0,10);
      const val = map.get(d) || { date: d, amount: 0 };
      val.amount += (p.amount || 0);
      map.set(d, val);
    });
    return Array.from(map.values()).sort((a,b) => a.date.localeCompare(b.date));
  }, [earnings]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Tailor Dashboard</h1>

          {/* Pending Payments Alert */}
          {pendingPayments.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h2 className="text-lg font-semibold text-blue-900 mb-3 flex items-center">
                <FiCreditCard className="mr-2" />
                Pending Payments ({pendingPayments.length})
              </h2>
              <p className="text-sm text-blue-700 mb-3">
                You have {pendingPayments.length} pending payment{pendingPayments.length > 1 ? 's' : ''} waiting for customer payment.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingPayments.slice(0, 4).map((payment) => (
                  <Link
                    key={payment._id}
                    to={`/tailor/orders/${payment.orderId?._id || payment.orderId}`}
                    className="bg-white p-3 rounded border border-blue-200 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-sm">Order #{payment.orderId?.orderNumber || 'N/A'}</p>
                        <p className="text-xs text-gray-600">{payment.customerId?.name || 'Customer'}</p>
                        <p className="text-xs text-gray-500">{payment.serviceId?.name}</p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="font-bold text-blue-900">${payment.amount?.toFixed(2) || '0.00'}</p>
                        <p className="text-xs text-gray-500">Pending</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {pendingPayments.length > 4 && (
                <Link
                  to="/tailor/orders"
                  className="text-sm text-blue-700 hover:text-blue-900 underline mt-2 inline-block"
                >
                  View all pending payments →
                </Link>
              )}
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">New Orders</p>
                  <p className="text-3xl font-bold mt-2">{stats?.newOrders || 0}</p>
                </div>
                <FiAlertCircle className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Active Orders</p>
                  <p className="text-3xl font-bold mt-2">{stats?.activeOrders || 0}</p>
                </div>
                <FiPackage className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Earnings</p>
                  <p className="text-3xl font-bold mt-2">${stats?.totalEarnings?.toLocaleString() || 0}</p>
                </div>
                <FiDollarSign className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Rating</p>
                  <p className="text-3xl font-bold mt-2">{stats?.averageRating?.toFixed(1) || '0.0'}</p>
                </div>
                <FiStar className="text-4xl text-black" />
              </div>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Orders Over Time</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ordersByDate}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="orders" stroke="#2563eb" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Earnings Over Time</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={earningsByDate}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#404040" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Recent Orders</h2>
            {recentOrders.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No orders yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white border-b-2 border-black">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {recentOrders.map((order) => (
                      <tr key={order._id}>
                        <td className="px-4 py-3 text-sm">{order.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{order.customerId?.name}</td>
                        <td className="px-4 py-3 text-sm">{order.serviceId?.name}</td>
                        <td className="px-4 py-3">
                          <span className={`badge badge-${
                            order.status === 'delivered' ? 'success' :
                            order.status === 'cancelled' ? 'danger' :
                            order.status === 'confirmed' ? 'info' :
                            order.status === 'in-progress' ? 'primary' :
                            'warning'
                          }`}>
                            {order.status === 'pending' ? 'Yet to Confirm' :
                             order.status === 'cancelled' && order.cancelledBy === 'tailor' ? 'Cancelled by Tailor' :
                             order.status === 'cancelled' && order.cancelledBy === 'customer' ? 'Cancelled by Customer' :
                             order.status === 'cancelled' ? 'Cancelled' :
                             order.status.charAt(0).toUpperCase() + order.status.slice(1).replace('-', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link to={`/tailor/orders`} className="text-black hover:underline text-sm">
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
        </main>
      </div>
    </div>
  );
};

export default TailorDashboard;


