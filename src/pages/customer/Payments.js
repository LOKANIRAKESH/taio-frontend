import React, { useEffect, useState, useCallback } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiDollarSign, FiDownload, FiFileText, FiRefreshCw, FiCreditCard } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const Payments = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [payments, setPayments] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]); // Orders ready for payment
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [processingPayments, setProcessingPayments] = useState({});

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      // Fetch payments and orders with status 'ready' or 'accepted'
      const [paymentsRes, readyOrdersRes, acceptedOrdersRes] = await Promise.all([
        api.get('/customers/payments', { params }),
        api.get('/customers/orders', { params: { status: 'ready' } }).catch(() => ({ data: { orders: [] } })),
        api.get('/customers/orders', { params: { status: 'accepted' } }).catch(() => ({ data: { orders: [] } }))
      ]);
      setPayments(paymentsRes.data.payments);
      setSummary(paymentsRes.data.summary);
      // Combine orders with status 'ready' or 'accepted' that need payment
      const allPendingOrders = [
        ...(readyOrdersRes.data.orders || []),
        ...(acceptedOrdersRes.data.orders || [])
      ];
      setPendingOrders(allPendingOrders);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Listen for real-time payment and order status updates
  useEffect(() => {
    if (!socket) return;

    const handlePaymentConfirmed = (data) => {
      console.log('Payment confirmed:', data);
      
      // Update payments list immediately
      setPayments(prevPayments => {
        // Check if payment already exists in list
        const existingIndex = prevPayments.findIndex(p => p._id === data.paymentId);
        
        if (existingIndex !== -1) {
          // Update existing payment status
          const updatedPayments = [...prevPayments];
          updatedPayments[existingIndex] = {
            ...updatedPayments[existingIndex],
            status: 'completed',
            transactionId: data.transactionId || updatedPayments[existingIndex].transactionId
          };
          return updatedPayments;
        } else {
          // Add new completed payment to the top of the list
          return [
            {
              _id: data.paymentId,
              orderId: { orderNumber: data.orderNumber },
              tailorId: { businessName: 'Tailor' }, // Will be populated on refresh
              amount: data.amount,
              paymentType: 'full',
              status: 'completed',
              transactionId: data.transactionId || `txn_${Date.now()}`,
              createdAt: new Date()
            },
            ...prevPayments
          ];
        }
      });
      
      // Remove from pending orders if order was delivered
      if (data.orderStatus === 'delivered') {
        setPendingOrders(prev => prev.filter(order => 
          order._id !== data.orderId && order._id !== data.orderId?._id
        ));
      }
      
      // Update summary immediately
      setSummary(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          totalPaid: (prev.totalPaid || 0) + (data.amount || 0),
          totalPayments: (prev.totalPayments || 0) + 1
        };
      });
      
      // Refresh to get complete data with populated fields
      setTimeout(() => {
        fetchPayments();
      }, 500);
      
      toast.success(`💰 Payment of $${data.amount?.toFixed(2) || '0.00'} confirmed! ${data.orderStatus === 'delivered' ? 'Order delivered!' : ''}`, {
        duration: 5000,
        icon: '✅',
      });
    };

    const handlePendingPaymentCreated = (data) => {
      console.log('Pending payment created:', data);
      fetchPayments();
      toast.info(`Pending payment of $${data.amount?.toFixed(2) || '0.00'} created for Order #${data.orderNumber || ''}`, {
        duration: 5000,
        icon: '💳',
      });
    };

    const handleOrderStatusChange = (data) => {
      if (data.status === 'accepted') {
        console.log('Order accepted - checking for pending payment:', data);
        // Fetch payments to see if pending payment was created
        setTimeout(() => {
          fetchPayments();
        }, 500);
      } else if (data.status === 'ready') {
        console.log('Order ready for payment:', data);
        fetchPayments();
        toast.info(`Order #${data.orderNumber || ''} is ready for payment!`, {
          duration: 5000,
        });
      } else if (data.status === 'delivered') {
        fetchPayments();
      }
    };

    socket.on('payment-confirmed', handlePaymentConfirmed);
    socket.on('pending-payment-created', handlePendingPaymentCreated);
    socket.on('order-status-changed', handleOrderStatusChange);

    return () => {
      socket.off('payment-confirmed', handlePaymentConfirmed);
      socket.off('pending-payment-created', handlePendingPaymentCreated);
      socket.off('order-status-changed', handleOrderStatusChange);
    };
  }, [socket, fetchPayments]);

  const handleMakePayment = async (order) => {
    if (!order) return;
    
    const amountDue = (order.pricing?.totalAmount || order.pricing?.servicePrice || 0) - (order.pricing?.advancePaid || 0);
    if (amountDue <= 0) {
      toast.error('No payment due');
      return;
    }

    setProcessingPayments(prev => ({ ...prev, [order._id]: true }));
    const toastId = toast.loading(`Processing payment for Order #${order.orderNumber}...`);

    try {
      // Process mock payment directly - no modal needed
      const paymentType = order.pricing?.advancePaid > 0 ? 'final' : 'full';
      
      const response = await api.post('/payments/process', {
        orderId: order._id,
        amount: amountDue,
        paymentType
      });

      if (response.data.success) {
        toast.success(`💰 Payment of $${amountDue.toFixed(2)} processed successfully!`, {
          id: toastId,
          duration: 4000,
          icon: '✅',
        });
        
        // Remove from pending orders and refresh
        setPendingOrders(prev => prev.filter(o => o._id !== order._id));
        setTimeout(() => {
          fetchPayments();
        }, 1000);
      } else {
        throw new Error(response.data.message || 'Payment processing failed');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(error.response?.data?.message || 'Failed to process payment', {
        id: toastId,
        duration: 5000,
      });
    } finally {
      setProcessingPayments(prev => ({ ...prev, [order._id]: false }));
    }
  };

  const handleDeclinePayment = async (order) => {
    if (!order) return;
    const toastId = toast.loading(`Declining payment and cancelling Order #${order.orderNumber}...`);
    try {
      await api.put(`/orders/${order._id}/cancel`, { reason: 'Customer declined payment' });
      toast.success('Order cancelled successfully', { id: toastId });
      setPendingOrders(prev => prev.filter(o => o._id !== order._id));
      setTimeout(() => {
        fetchPayments();
      }, 500);
    } catch (error) {
      console.error('Decline payment (cancel order) error:', error);
      toast.error(error.response?.data?.message || 'Failed to cancel order', { id: toastId });
    }
  };

  const downloadInvoice = async (paymentId) => {
    try {
      const response = await api.get(`/payments/${paymentId}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${paymentId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Invoice downloaded');
    } catch (error) {
      toast.error('Failed to download invoice');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      completed: 'badge-success',
      pending: 'badge-warning',
      failed: 'badge-danger',
      refunded: 'badge-info'
    };
    return badges[status] || 'badge-secondary';
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-3xl font-bold">Payment History</h1>
            <button onClick={fetchPayments} className="btn-secondary">
              <FiRefreshCw className="inline mr-2" />
              Refresh
            </button>
          </div>

          {/* Pending Payments Alert */}
          {pendingOrders.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h2 className="text-lg font-semibold text-yellow-900 mb-3 flex items-center">
                <FiCreditCard className="mr-2" />
                Pending Payments ({pendingOrders.length})
              </h2>
              <p className="text-sm text-yellow-700 mb-3">
                You have {pendingOrders.length} order{pendingOrders.length > 1 ? 's' : ''} ready for payment. Please complete the payment to receive your order.
              </p>
              <div className="space-y-2">
                {pendingOrders.map((order) => {
                  // Calculate amount due (total - advance paid)
                  const totalAmount = order.pricing?.totalAmount || order.pricing?.servicePrice || 0;
                  const advancePaid = order.pricing?.advancePaid || 0;
                  const amountDue = totalAmount - advancePaid;
                  
                  return (
                    <div key={order._id} className="flex items-center justify-between bg-white p-3 rounded border border-yellow-200">
                      <div className="flex-1">
                        <p className="font-medium text-sm">Order #{order.orderNumber}</p>
                        <p className="text-xs text-gray-600">{order.serviceId?.name} - {order.tailorId?.businessName}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Status: <span className="capitalize">{order.status === 'accepted' ? 'Accepted' : 'Ready'}</span>
                        </p>
                      </div>
                      <div className="text-right mr-4">
                        <p className="text-xs text-gray-500">Amount Due</p>
                        <p className="font-bold text-yellow-900">${amountDue.toFixed(2)}</p>
                        {advancePaid > 0 && (
                          <p className="text-xs text-gray-400">Advance: ${advancePaid.toFixed(2)}</p>
                        )}
                      </div>
                      <div className="relative inline-block text-left">
                        <details className="dropdown">
                          <summary className={`btn-primary text-sm whitespace-nowrap ${processingPayments[order._id] ? 'opacity-70 cursor-not-allowed' : ''}`}
                                   disabled={processingPayments[order._id]}>
                            {processingPayments[order._id] ? (
                              <>
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-2 inline-block"></div>
                                Processing...
                              </>
                            ) : (
                              'Make'
                            )}
                          </summary>
                          <div className="absolute right-0 z-10 mt-2 w-44 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => handleDeclinePayment(order)}
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                              >
                                Decline Payment
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMakePayment(order)}
                                className="w-full text-left px-4 py-2 text-sm text-gray-900 hover:bg-gray-50"
                              >
                                Make Payment
                              </button>
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Summary Cards */}
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Paid</p>
                    <p className="text-3xl font-bold mt-2">${summary.totalPaid.toFixed(2)}</p>
                  </div>
                  <FiDollarSign className="text-4xl text-black" />
                </div>
              </div>
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">Total Transactions</p>
                    <p className="text-3xl font-bold mt-2">{summary.totalPayments}</p>
                  </div>
                  <FiFileText className="text-4xl text-black" />
                </div>
              </div>
            </div>
          )}

          {/* Filter */}
          <div className="card mb-6">
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Filter by Status:</label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="input-field w-auto"
              >
                <option value="all">All Payments</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>

          {/* Payments Table */}
          <div className="card">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
              </div>
            ) : payments.length === 0 ? (
              <p className="text-center py-12 text-gray-500">No payment history found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Transaction ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tailor</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {payments.map((payment) => (
                      <tr key={payment._id}>
                        <td className="px-4 py-3 text-sm font-mono text-gray-600">
                          {payment.transactionId?.substring(0, 12) || 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm">{payment.orderId?.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{payment.tailorId?.businessName}</td>
                        <td className="px-4 py-3 text-sm font-semibold">${payment.amount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-sm capitalize">{payment.paymentType}</td>
                        <td className="px-4 py-3">
                          <span className={`badge ${getStatusBadge(payment.status)}`}>
                            {payment.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {format(new Date(payment.createdAt), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-4 py-3">
                          {payment.status === 'completed' && (
                            <button
                              onClick={() => downloadInvoice(payment._id)}
                              className="text-black hover:text-black text-sm flex items-center"
                            >
                              <FiDownload className="mr-1" />
                              Invoice
                            </button>
                          )}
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

export default Payments;


