import React, { useState, useEffect, useCallback } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiDollarSign, FiFileText, FiTrendingUp, FiTrendingDown, FiPlus, FiDownload, FiFilter } from 'react-icons/fi';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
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

const Finances = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'invoices', 'expenses'
  const [loading, setLoading] = useState(true);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    customerId: '',
    orderId: '',
    items: [{ description: '', quantity: 1, unitPrice: 0 }],
    taxRate: 0,
    discount: 0,
    dueDate: '',
    notes: ''
  });
  const [expenseForm, setExpenseForm] = useState({
    category: 'supplies',
    description: '',
    amount: 0,
    expenseDate: new Date().toISOString().slice(0, 10),
    vendor: '',
    paymentMethod: 'card',
    tags: [],
    notes: ''
  });

  const fetchSummary = useCallback(async () => {
    try {
      const response = await api.get('/tailors/finances/summary');
      setSummary(response.data.summary);
    } catch (error) {
      console.error('Failed to fetch summary:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    if (activeTab === 'invoices') fetchInvoices();
    if (activeTab === 'expenses') fetchExpenses();
  }, [activeTab, fetchSummary]);

  // Listen for real-time finance updates via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleFinanceUpdated = (data) => {
      console.log('Finance updated in Finances:', data);
      
      // Refresh summary to show updated earnings
      fetchSummary();
      
      // Update summary immediately
      setSummary(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          revenue: (prev.revenue || 0) + data.amount,
          netProfit: (prev.netProfit || 0) + data.amount
        };
      });
      
      toast.success(`Payment of $${data.amount?.toFixed(2) || '0.00'} received! Finance updated.`, {
        duration: 4000,
        icon: '💰',
      });
    };

    const handlePaymentReceived = (data) => {
      console.log('Payment received in Finances:', data);
      
      // Update summary with new payment
      if (data.tailorEarnings) {
        setSummary(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            revenue: data.tailorEarnings.newTotal || (prev.revenue || 0) + data.amount,
            netProfit: (prev.netProfit || 0) + data.amount
          };
        });
      }
      
      // Refresh to get complete data
      setTimeout(() => {
        fetchSummary();
      }, 500);
    };

    const handleOrderCompleted = (data) => {
      console.log('Order completed in Finances:', data);
      
      // Refresh finance summary when order is completed
      fetchSummary();
      
      toast.success(`Order #${data.orderNumber || ''} completed! Total earnings: $${data.totalEarnings?.toLocaleString() || '0.00'}`, {
        duration: 5000,
        icon: '🎉',
      });
    };

    socket.on('finance-updated', handleFinanceUpdated);
    socket.on('payment-received', handlePaymentReceived);
    socket.on('order-completed', handleOrderCompleted);

    return () => {
      socket.off('finance-updated', handleFinanceUpdated);
      socket.off('payment-received', handlePaymentReceived);
      socket.off('order-completed', handleOrderCompleted);
    };
  }, [socket, fetchSummary]);

  const fetchInvoices = async () => {
    try {
      const response = await api.get('/tailors/invoices');
      setInvoices(response.data.invoices || []);
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
    }
  };

  const fetchExpenses = async () => {
    try {
      const response = await api.get('/tailors/expenses');
      setExpenses(response.data.expenses || []);
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
    }
  };

  const handleInvoiceSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tailors/invoices', invoiceForm);
      toast.success('Invoice created');
      setShowInvoiceModal(false);
      fetchInvoices();
      fetchSummary();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create invoice');
    }
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tailors/expenses', expenseForm);
      toast.success('Expense recorded');
      setShowExpenseModal(false);
      fetchExpenses();
      fetchSummary();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create expense');
    }
  };

  const COLORS = ['#000000', '#a3a3a3', '#404040', '#737373', '#d4d4d4', '#171717'];

  const expenseChartData = summary?.expensesByCategory 
    ? Object.entries(summary.expensesByCategory).map(([category, amount]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value: parseFloat(amount.toFixed(2))
      }))
    : [];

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
            <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FiDollarSign />
              Financial Management
            </h1>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  try {
                    const response = await api.get('/tailors/reports/pdf', {
                      responseType: 'blob'
                    });
                    const url = window.URL.createObjectURL(new Blob([response.data]));
                    const link = document.createElement('a');
                    link.href = url;
                    link.setAttribute('download', `financial-report-${Date.now()}.pdf`);
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    toast.success('Report downloaded');
                  } catch (error) {
                    toast.error('Failed to download report');
                  }
                }}
                className="btn-secondary flex items-center gap-2"
              >
                <FiDownload />
                Download Report
              </button>
              <button
                onClick={() => setShowInvoiceModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <FiPlus />
                New Invoice
              </button>
              <button
                onClick={() => setShowExpenseModal(true)}
                className="btn-secondary flex items-center gap-2"
              >
                <FiPlus />
                Add Expense
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 font-medium ${
                activeTab === 'summary'
                  ? 'border-b-2 border-black text-black'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Summary
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`px-4 py-2 font-medium ${
                activeTab === 'invoices'
                  ? 'border-b-2 border-black text-black'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Invoices
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 font-medium ${
                activeTab === 'expenses'
                  ? 'border-b-2 border-black text-black'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Expenses
            </button>
          </div>

          {/* Summary Tab */}
          {activeTab === 'summary' && summary && (
            <div className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold text-black mt-1">
                        ${summary.revenue?.toLocaleString() || 0}
                      </p>
                    </div>
                    <FiTrendingUp className="text-3xl text-black" />
                  </div>
                </div>

                <div className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Expenses</p>
                      <p className="text-2xl font-bold text-black mt-1">
                        ${summary.expenses?.toLocaleString() || 0}
                      </p>
                    </div>
                    <FiTrendingDown className="text-3xl text-black" />
                  </div>
                </div>

                <div className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Net Profit</p>
                      <p className={`text-2xl font-bold mt-1 ${
                        (summary.netProfit || 0) >= 0 ? 'text-black' : 'text-black'
                      }`}>
                        ${summary.netProfit?.toLocaleString() || 0}
                      </p>
                    </div>
                    <FiDollarSign className="text-3xl text-black" />
                  </div>
                </div>

                <div className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Pending Invoices</p>
                      <p className="text-2xl font-bold text-black mt-1">
                        ${summary.pendingAmount?.toLocaleString() || 0}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">{summary.pendingInvoices || 0} invoices</p>
                    </div>
                    <FiFileText className="text-3xl text-black" />
                  </div>
                </div>
              </div>

              {/* Expenses Chart */}
              {expenseChartData.length > 0 && (
                <div className="card">
                  <h2 className="text-xl font-semibold mb-4">Expenses by Category</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseChartData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {expenseChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Invoices Tab */}
          {activeTab === 'invoices' && (
            <div className="card">
              <div className="overflow-x-auto">
                {invoices.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No invoices yet</p>
                ) : (
                  <table className="w-full">
                    <thead className="bg-white">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {invoices.map((invoice) => (
                        <tr key={invoice._id}>
                          <td className="px-4 py-3 text-sm font-medium">{invoice.invoiceNumber}</td>
                          <td className="px-4 py-3 text-sm">{invoice.customerId?.name || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm">
                            {new Date(invoice.issueDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {new Date(invoice.dueDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium">${invoice.total.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <span className={`badge badge-${
                              invoice.status === 'paid' ? 'success' :
                              invoice.status === 'overdue' ? 'danger' :
                              invoice.status === 'sent' ? 'warning' :
                              'info'
                            }`}>
                              {invoice.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <a
                              href={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/tailors/invoices/${invoice._id}/pdf`}
                              download
                              className="text-black hover:text-black text-sm flex items-center gap-1"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FiDownload />
                              PDF
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Expenses Tab */}
          {activeTab === 'expenses' && (
            <div className="card">
              <div className="overflow-x-auto">
                {expenses.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No expenses recorded</p>
                ) : (
                  <table className="w-full">
                    <thead className="bg-white">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {expenses.map((expense) => (
                        <tr key={expense._id}>
                          <td className="px-4 py-3 text-sm">
                            {new Date(expense.expenseDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className="badge badge-info">
                              {expense.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">{expense.description}</td>
                          <td className="px-4 py-3 text-sm">{expense.vendor || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm font-medium text-black">
                            ${expense.amount.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-sm">{expense.paymentMethod}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* Invoice Modal */}
          {showInvoiceModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Create Invoice</h2>
                  <button onClick={() => setShowInvoiceModal(false)} className="text-gray-500">
                    <FiDownload />
                  </button>
                </div>
                <form onSubmit={handleInvoiceSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Customer</label>
                      <input
                        type="text"
                        required
                        className="input-field"
                        placeholder="Customer ID or Name"
                        value={invoiceForm.customerId}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, customerId: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Due Date</label>
                      <input
                        type="date"
                        required
                        className="input-field"
                        value={invoiceForm.dueDate}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Items</label>
                    {invoiceForm.items.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 mb-2">
                        <input
                          type="text"
                          className="input-field col-span-5"
                          placeholder="Description"
                          value={item.description}
                          onChange={(e) => {
                            const items = [...invoiceForm.items];
                            items[idx].description = e.target.value;
                            setInvoiceForm({ ...invoiceForm, items });
                          }}
                        />
                        <input
                          type="number"
                          className="input-field col-span-2"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => {
                            const items = [...invoiceForm.items];
                            items[idx].quantity = parseFloat(e.target.value) || 0;
                            items[idx].total = items[idx].quantity * items[idx].unitPrice;
                            setInvoiceForm({ ...invoiceForm, items });
                          }}
                        />
                        <input
                          type="number"
                          className="input-field col-span-3"
                          placeholder="Unit Price"
                          value={item.unitPrice}
                          onChange={(e) => {
                            const items = [...invoiceForm.items];
                            items[idx].unitPrice = parseFloat(e.target.value) || 0;
                            items[idx].total = items[idx].quantity * items[idx].unitPrice;
                            setInvoiceForm({ ...invoiceForm, items });
                          }}
                        />
                        <div className="col-span-2 flex items-center">
                          <span className="font-medium">${(item.total || 0).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setInvoiceForm({
                        ...invoiceForm,
                        items: [...invoiceForm.items, { description: '', quantity: 1, unitPrice: 0 }]
                      })}
                      className="btn-secondary btn-sm mt-2"
                    >
                      Add Item
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Tax Rate (%)</label>
                      <input
                        type="number"
                        className="input-field"
                        value={invoiceForm.taxRate}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, taxRate: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Discount ($)</label>
                      <input
                        type="number"
                        className="input-field"
                        value={invoiceForm.discount}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, discount: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setShowInvoiceModal(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Create Invoice
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Expense Modal */}
          {showExpenseModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full">
                <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Add Expense</h2>
                  <button onClick={() => setShowExpenseModal(false)} className="text-gray-500">
                    <FiDownload />
                  </button>
                </div>
                <form onSubmit={handleExpenseSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Category</label>
                      <select
                        className="input-field"
                        value={expenseForm.category}
                        onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                      >
                        <option value="supplies">Supplies</option>
                        <option value="equipment">Equipment</option>
                        <option value="rent">Rent</option>
                        <option value="utilities">Utilities</option>
                        <option value="marketing">Marketing</option>
                        <option value="transportation">Transportation</option>
                        <option value="professional">Professional</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Amount</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        className="input-field"
                        value={expenseForm.amount}
                        onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <input
                      type="text"
                      required
                      className="input-field"
                      value={expenseForm.description}
                      onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Vendor</label>
                      <input
                        type="text"
                        className="input-field"
                        value={expenseForm.vendor}
                        onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Payment Method</label>
                      <select
                        className="input-field"
                        value={expenseForm.paymentMethod}
                        onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                      >
                        <option value="card">Card</option>
                        <option value="cash">Cash</option>
                        <option value="bank-transfer">Bank Transfer</option>
                        <option value="check">Check</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Date</label>
                    <input
                      type="date"
                      required
                      className="input-field"
                      value={expenseForm.expenseDate}
                      onChange={(e) => setExpenseForm({ ...expenseForm, expenseDate: e.target.value })}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setShowExpenseModal(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Add Expense
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Finances;

