import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiShoppingBag, FiPackage, FiHeart, FiPlus, FiDollarSign, FiTrendingUp, FiCreditCard } from 'react-icons/fi';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      const response = await api.get('/customers/dashboard');
      setStats(response.data.stats);
      setRecentOrders(response.data.recentOrders || []);
      setPendingPayments(response.data.pendingPayments || []);
      setAnalytics(response.data.analytics || {
        ordersOverTime: [],
        spendOverTime: [],
        ordersByStatus: {},
        totalSpent: 0,
        averageOrderValue: 0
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

  // Listen for real-time order status updates via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleOrderStatusChange = (data) => {
      console.log('Order status changed in CustomerDashboard:', data);
      
      // Update recent orders list
      setRecentOrders(prevOrders => 
        prevOrders.map(order => {
          if (order._id === data.orderId || order._id === data.orderId?._id) {
            return {
              ...order,
              status: data.status,
              cancelledBy: data.cancelledBy
            };
          }
          return order;
        })
      );

      // Refresh dashboard data to update stats
      setTimeout(() => {
        fetchDashboardData();
      }, 500);

      // Show notification
      const statusMessages = {
        'accepted': '✅ Your order has been accepted!',
        'confirmed': '✅ Order confirmed by tailor',
        'in-progress': '👔 Tailor has started working on your order',
        'ready': '📦 Your order is ready!',
        'delivered': '🎊 Order delivered!',
        'cancelled': '❌ Order has been cancelled'
      };

      const message = statusMessages[data.status] || `Order #${data.orderNumber || ''} status updated`;
      toast.info(message, {
        duration: 4000,
      });
    };

    const handleNewOrder = (data) => {
      console.log('New order placed in CustomerDashboard:', data);
      // Refresh dashboard to show new order
      fetchDashboardData();
    };

    const handleOrderCancelled = (data) => {
      console.log('Order cancelled in CustomerDashboard:', data);
      
      setRecentOrders(prevOrders => 
        prevOrders.map(order => {
          if (order._id === data.orderId || order._id === data.orderId?._id) {
            return {
              ...order,
              status: 'cancelled',
              cancelledBy: data.cancelledBy || 'tailor'
            };
          }
          return order;
        })
      );

      // Refresh stats
      fetchDashboardData();

      toast.error(`Order #${data.orderNumber || ''} has been cancelled`, {
        duration: 4000,
      });
    };

    const handlePaymentConfirmed = (data) => {
      console.log('Payment confirmed in CustomerDashboard:', data);
      
      // Remove from pending payments
      setPendingPayments(prev => prev.filter(p => p._id !== data.paymentId));
      
      // Update order status immediately
      if (data.orderStatus === 'delivered') {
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
      }
      
      // Update stats immediately with new payment
      setStats(prevStats => {
        if (!prevStats) return prevStats;
        return {
          ...prevStats,
          totalSpent: (prevStats.totalSpent || 0) + (data.amount || 0)
        };
      });
      
      // Refresh dashboard to update all stats
      fetchDashboardData();
      
      if (data.orderStatus === 'delivered') {
        toast.success(`✅ Payment confirmed! Order #${data.orderNumber || ''} has been delivered.`, {
          duration: 5000,
          icon: '🎉',
        });
      } else {
        toast.success(`✅ Payment of $${data.amount?.toFixed(2) || '0.00'} confirmed!`, {
          duration: 4000,
          icon: '💰',
        });
      }
    };

    const handlePendingPaymentCreated = (data) => {
      console.log('Pending payment created in CustomerDashboard:', data);
      
      // Fetch dashboard to get updated pending payments
      setTimeout(() => {
        fetchDashboardData();
      }, 500);
      
      toast.info(`Pending payment of $${data.amount?.toFixed(2) || '0.00'} created for Order #${data.orderNumber || ''}`, {
        duration: 5000,
        icon: '💳',
      });
    };

    socket.on('order-status-changed', handleOrderStatusChange);
    socket.on('order-placed', handleNewOrder);
    socket.on('order-cancelled', handleOrderCancelled);
    socket.on('payment-confirmed', handlePaymentConfirmed);
    socket.on('pending-payment-created', handlePendingPaymentCreated);

    return () => {
      socket.off('order-status-changed', handleOrderStatusChange);
      socket.off('order-placed', handleNewOrder);
      socket.off('order-cancelled', handleOrderCancelled);
      socket.off('payment-confirmed', handlePaymentConfirmed);
      socket.off('pending-payment-created', handlePendingPaymentCreated);
    };
  }, [socket, fetchDashboardData]);

  // Prepare pie chart data for orders by status
  const statusChartData = analytics ? Object.entries(analytics.ordersByStatus || {}).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' '),
    value: count
  })) : [];

  const COLORS = ['#000000', '#404040', '#737373', '#a3a3a3', '#d4d4d4', '#171717'];

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border-2 border-black rounded shadow-lg">
          <p className="font-semibold text-black">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.name === 'amount' || entry.name === 'Amount' ? `$${entry.value.toFixed(2)}` : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const exportCsv = () => {
    const headers = ['OrderNumber','Tailor','Service','Status','Amount','Date'];
    const rows = (recentOrders || []).map(o => [
      o.orderNumber,
      o.tailorId?.businessName || '',
      o.serviceId?.name || '',
      o.status,
      o.pricing?.totalAmount ?? '',
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customer-dashboard-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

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
          <div className="mb-6">
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-600 mt-2">Welcome back, {user?.name}!</p>
          </div>

          {/* Pending Payments Alert */}
          {pendingPayments.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h2 className="text-lg font-semibold text-yellow-900 mb-3 flex items-center">
                <FiCreditCard className="mr-2" />
                Pending Payments ({pendingPayments.length})
              </h2>
              <p className="text-sm text-yellow-700 mb-3">
                You have {pendingPayments.length} pending payment{pendingPayments.length > 1 ? 's' : ''} that need your attention.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingPayments.slice(0, 4).map((payment) => (
                  <Link
                    key={payment._id}
                    to={`/customer/orders/${payment.orderId?._id || payment.orderId}`}
                    className="bg-white p-3 rounded border border-yellow-200 hover:border-yellow-300 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-sm">Order #{payment.orderId?.orderNumber || 'N/A'}</p>
                        <p className="text-xs text-gray-600">{payment.tailorId?.businessName}</p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="font-bold text-yellow-900">${payment.amount?.toFixed(2) || '0.00'}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {pendingPayments.length > 4 && (
                <Link
                  to="/customer/payments"
                  className="text-sm text-yellow-700 hover:text-yellow-900 underline mt-2 inline-block"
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
                  <p className="text-gray-600 text-sm">Total Orders</p>
                  <p className="text-3xl font-bold mt-2">{stats?.totalOrders || 0}</p>
                </div>
                <FiShoppingBag className="text-4xl text-black" />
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
                  <p className="text-gray-600 text-sm">Total Spent</p>
                  <p className="text-3xl font-bold mt-2">${stats?.totalSpent?.toFixed(2) || '0.00'}</p>
                </div>
                <FiDollarSign className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Avg Order Value</p>
                  <p className="text-3xl font-bold mt-2">${stats?.averageOrderValue?.toFixed(2) || '0.00'}</p>
                </div>
                <FiTrendingUp className="text-4xl text-black" />
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card mb-8">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to="/customer/tailors" className="btn-primary flex items-center justify-center space-x-2">
                <FiPlus />
                <span>Find Tailors</span>
              </Link>
              <Link to="/customer/orders/new" className="btn-secondary flex items-center justify-center space-x-2">
                <FiShoppingBag />
                <span>Place New Order</span>
              </Link>
              <Link to="/customer/orders" className="btn-secondary flex items-center justify-center space-x-2">
                <FiPackage />
                <span>View Orders</span>
              </Link>
            </div>
          </div>

          {/* Analytics */}
          {analytics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Orders Over Time */}
              <div className="card">
                <h2 className="text-xl font-semibold mb-4">Orders Over Time</h2>
                <div className="h-64">
                  {analytics.ordersOverTime && analytics.ordersOverTime.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={analytics.ordersOverTime}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="label" 
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis allowDecimals={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line 
                          type="monotone" 
                          dataKey="orders" 
                          stroke="#2563eb" 
                          strokeWidth={2}
                          dot={{ fill: '#2563eb', r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                      <p>No order data available for visualization</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Spend Over Time */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">Spend Over Time</h2>
                  <button onClick={exportCsv} className="btn-secondary text-sm">Export CSV</button>
                </div>
                <div className="h-64">
                  {analytics.spendOverTime && analytics.spendOverTime.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.spendOverTime}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="label" 
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="amount" fill="#404040" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-500">
                      <p>No spending data available for visualization</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Orders by Status - Pie Chart */}
          {analytics && statusChartData.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="card">
                <h2 className="text-xl font-semibold mb-4">Orders by Status</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Summary Card */}
              <div className="card">
                <h2 className="text-xl font-semibold mb-4">Summary</h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Total Orders</span>
                    <span className="font-semibold">{stats?.totalOrders || 0}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Active Orders</span>
                    <span className="font-semibold text-black">{stats?.activeOrders || 0}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Total Spent</span>
                    <span className="font-semibold text-black">${stats?.totalSpent?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b">
                    <span className="text-gray-600">Average Order</span>
                    <span className="font-semibold">${stats?.averageOrderValue?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Favorite Tailors</span>
                    <span className="font-semibold text-black">{stats?.favoriteTailors || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Orders */}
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
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tailor</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {recentOrders.map((order) => (
                      <tr key={order._id}>
                        <td className="px-4 py-3 text-sm">{order.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{order.tailorId?.businessName}</td>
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
                          <Link to={`/customer/orders/${order._id}`} className="text-black hover:underline text-sm">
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

export default CustomerDashboard;


