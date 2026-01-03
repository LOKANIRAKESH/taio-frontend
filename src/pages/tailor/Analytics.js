import React, { useState, useEffect } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import {
  FiDollarSign,
  FiPackage,
  FiUsers,
  FiTrendingUp,
  FiClock,
  FiBarChart,
  FiShoppingBag,
  FiStar
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import toast from 'react-hot-toast';

const Analytics = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    try {
      const response = await api.get('/tailors/analytics', {
        params: { period }
      });
      setAnalytics(response.data.analytics);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#000000', '#404040', '#737373', '#a3a3a3', '#d4d4d4', '#171717', '#262626'];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">No analytics data available</p>
      </div>
    );
  }

  const statusChartData = Object.entries(analytics.orders.statusDistribution || {}).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' '),
    value: count
  }));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FiBarChart />
              Analytics Dashboard
            </h1>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="input-field max-w-xs"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="365">Last year</option>
            </select>
          </div>

          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-black mt-1">
                    ${analytics.overview.totalRevenue?.toLocaleString() || 0}
                  </p>
                </div>
                <FiDollarSign className="text-3xl text-black" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold text-black mt-1">
                    {analytics.overview.totalOrders || 0}
                  </p>
                </div>
                <FiPackage className="text-3xl text-black" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Unique Customers</p>
                  <p className="text-2xl font-bold text-black mt-1">
                    {analytics.overview.uniqueCustomers || 0}
                  </p>
                </div>
                <FiUsers className="text-3xl text-black" />
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Completion Rate</p>
                  <p className="text-2xl font-bold text-black mt-1">
                    {analytics.overview.completionRate || 0}%
                  </p>
                </div>
                <FiTrendingUp className="text-3xl text-black" />
              </div>
            </div>
          </div>

          {/* Secondary Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="card">
              <p className="text-sm text-gray-600">Average Order Value</p>
              <p className="text-xl font-bold mt-1">${analytics.overview.avgOrderValue?.toFixed(2) || 0}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Avg Completion Time</p>
              <p className="text-xl font-bold mt-1">{analytics.overview.avgCompletionTime?.toFixed(1) || 0} days</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Active Orders</p>
              <p className="text-xl font-bold mt-1">{analytics.overview.activeOrders || 0}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-600">Orders Per Day</p>
              <p className="text-xl font-bold mt-1">{analytics.performance.ordersPerDay?.toFixed(1) || 0}</p>
            </div>
          </div>

          {/* Revenue & Orders Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Revenue Over Time</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.revenue.timeSeries || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis />
                    <Tooltip formatter={(value) => `$${value}`} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#404040"
                      strokeWidth={2}
                      name="Revenue ($)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Orders Over Time</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.orders.timeSeries || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="orders" fill="#000000" name="Orders" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Revenue by Service & Status Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Revenue by Service</h2>
              <div className="h-64 overflow-y-auto">
                {analytics.revenue.byService && analytics.revenue.byService.length > 0 ? (
                  <div className="space-y-3">
                    {analytics.revenue.byService.slice(0, 8).map((service, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 bg-white rounded">
                        <div>
                          <p className="font-medium">{service.name}</p>
                          <p className="text-sm text-gray-600">{service.orders} orders</p>
                        </div>
                        <p className="font-bold text-black">${service.revenue.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No service data</p>
                )}
              </div>
            </div>

            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Order Status Distribution</h2>
              <div className="h-64">
                {statusChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#000000"
                        dataKey="value"
                      >
                        {statusChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-gray-500 py-8">No status data</p>
                )}
              </div>
            </div>
          </div>

          {/* Customer Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Customer Breakdown</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white border-2 border-black rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiUsers className="text-black" />
                    <span className="font-medium">Total Customers</span>
                  </div>
                  <span className="text-2xl font-bold text-black">{analytics.customers.total || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white border-2 border-black rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiTrendingUp className="text-black" />
                    <span className="font-medium">New Customers</span>
                  </div>
                  <span className="text-2xl font-bold text-black">{analytics.customers.new || 0}</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-white border-2 border-black rounded-lg">
                  <div className="flex items-center gap-2">
                    <FiStar className="text-black" />
                    <span className="font-medium">Returning Customers</span>
                  </div>
                  <span className="text-2xl font-bold text-black">{analytics.customers.returning || 0}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Top Customers</h2>
              <div className="overflow-y-auto max-h-80">
                {analytics.customers.topCustomers && analytics.customers.topCustomers.length > 0 ? (
                  <table className="w-full">
                    <thead className="bg-white">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Customer</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Orders</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Total Spent</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Avg Order</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {analytics.customers.topCustomers.map((customer, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 text-sm">{customer.customer.name}</td>
                          <td className="px-3 py-2 text-sm">{customer.totalOrders}</td>
                          <td className="px-3 py-2 text-sm font-medium">${customer.totalSpent.toFixed(2)}</td>
                          <td className="px-3 py-2 text-sm">${customer.avgOrderValue.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-center text-gray-500 py-8">No customer data</p>
                )}
              </div>
            </div>
          </div>

          {/* Service Analytics */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Service Performance</h2>
            <div className="overflow-x-auto">
              {analytics.services.analytics && analytics.services.analytics.length > 0 ? (
                <table className="w-full">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Orders</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Avg Order Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {analytics.services.analytics.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 text-sm font-medium">{item.service.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{item.service.category}</td>
                        <td className="px-4 py-3 text-sm">{item.orders}</td>
                        <td className="px-4 py-3 text-sm font-medium text-black">${item.revenue.toFixed(2)}</td>
                        <td className="px-4 py-3 text-sm">${item.avgOrderValue.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-center text-gray-500 py-8">No service analytics available</p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Analytics;

