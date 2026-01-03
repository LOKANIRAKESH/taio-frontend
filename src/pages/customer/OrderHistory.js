import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { getStatusMessage, getStatusLabel, getStatusColor } from '../../utils/orderStatus';

const OrderHistory = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [chatLoading, setChatLoading] = useState({});

  const startChat = async (order) => {
    if (!order || !order.tailorId) {
      toast.error('Order information not available');
      return;
    }

    setChatLoading({ ...chatLoading, [order._id]: true });
    try {
      let tailorUserId = null;
      
      if (order.tailorId?.userId) {
        tailorUserId = typeof order.tailorId.userId === 'object' 
          ? (order.tailorId.userId._id || order.tailorId.userId) 
          : order.tailorId.userId;
      }
      
      if (!tailorUserId && order.tailorId?._id) {
        // Fallback: Fetch tailor details
        try {
          const tailorRes = await api.get(`/customers/tailors/${order.tailorId._id}`);
          const tailor = tailorRes.data?.tailor;
          if (tailor?.userId) {
            tailorUserId = typeof tailor.userId === 'object' ? tailor.userId._id : tailor.userId;
          }
        } catch (fetchError) {
          console.error('Failed to fetch tailor details:', fetchError);
        }
      }
      
      if (!tailorUserId) {
        toast.error('Cannot find tailor information');
        return;
      }

      const participantId = typeof tailorUserId === 'object' ? tailorUserId._id : tailorUserId;
      
      const res = await api.post('/chat/conversations', { participantId });
      const chatId = res.data?.chat?._id;
      
      if (chatId) {
        navigate(`/chat?chatId=${chatId}`);
        toast.success('Chat opened');
      } else {
        navigate('/chat');
      }
    } catch (e) {
      console.error('Start chat error:', e);
      toast.error(e.response?.data?.message || 'Failed to start chat');
    } finally {
      setChatLoading({ ...chatLoading, [order._id]: false });
    }
  };

  const fetchOrders = useCallback(async () => {
    try {
      const params = {};
      if (status) params.status = status;
      const response = await api.get('/customers/orders', { params });
      setOrders(response.data.orders || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      toast.error('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Listen for real-time order status updates via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleOrderStatusChange = (data) => {
      console.log('Order status changed in OrderHistory:', data);
      
      // Update the specific order in the list
      setOrders(prevOrders => {
        const updatedOrders = prevOrders.map(order => {
          if (order._id === data.orderId || order._id === data.orderId?._id || order._id?.toString() === data.orderId?.toString()) {
            return {
              ...order,
              status: data.status,
              cancelledBy: data.cancelledBy
            };
          }
          return order;
        });
        
        // Check if order exists in current list
        const orderExists = prevOrders.some(o => 
          o._id === data.orderId || 
          o._id === data.orderId?._id || 
          o._id?.toString() === data.orderId?.toString()
        );
        
        // If order not in current list but status matches filter, refresh
        if (!orderExists && (!status || data.status === status)) {
          // Refresh to get updated order
          setTimeout(() => fetchOrders(), 500);
          return prevOrders; // Return unchanged while refreshing
        }
        
        return updatedOrders;
      });

      // Show notification using status utility
      const message = getStatusMessage(data.status);
      toast.info(message, {
        duration: 4000,
      });
    };

    const handleNewOrder = (data) => {
      console.log('New order received in OrderHistory:', data);
      // If no status filter or status matches, add to list
      if (!status || data.status === status) {
        fetchOrders();
        toast.success(`Order #${data.orderNumber} has been placed!`, {
          duration: 3000,
        });
      }
    };

    const handleOrderCancelled = (data) => {
      console.log('Order cancelled in OrderHistory:', data);
      
      setOrders(prevOrders => 
        prevOrders.map(order => {
          if (order._id === data.orderId || order._id === data.orderId?._id) {
            return {
              ...order,
              status: data.status || 'cancelled',
              cancelledBy: data.cancelledBy || 'tailor'
            };
          }
          return order;
        })
      );

      toast.error(`Order #${data.orderNumber || ''} has been cancelled`, {
        duration: 4000,
      });
    };

    const handlePaymentConfirmed = (data) => {
      console.log('Payment confirmed in OrderHistory:', data);
      
      // Update order status if payment completed
      if (data.orderStatus === 'delivered') {
        setOrders(prevOrders => 
          prevOrders.map(order => {
            if (order._id === data.orderId || order._id === data.orderId?._id) {
              return {
                ...order,
                status: 'delivered',
                paymentStatus: 'fully-paid'
              };
            }
            return order;
          })
        );
        
        // Refresh orders to get updated data
        setTimeout(() => {
          fetchOrders();
        }, 500);
      }
      
      toast.success(`✅ Payment of $${data.amount?.toFixed(2) || '0.00'} confirmed! ${data.orderStatus === 'delivered' ? 'Order delivered!' : ''}`, {
        duration: 4000,
        icon: '💰',
      });
    };

    const handleReviewSubmitted = (data) => {
      console.log('Review submitted in OrderHistory:', data);
      
      // Update order status if review was for a delivered order
      if (data.orderId) {
        setOrders(prevOrders => 
          prevOrders.map(order => {
            if (order._id === data.orderId || order._id === data.orderId?._id) {
              return {
                ...order,
                hasReview: true
              };
            }
            return order;
          })
        );
      }
      
      toast.success(`⭐ Review submitted for Order #${data.orderNumber || ''}`, {
        duration: 4000,
        icon: '✅',
      });
    };

    socket.on('order-status-changed', handleOrderStatusChange);
    socket.on('order-placed', handleNewOrder);
    socket.on('order-cancelled', handleOrderCancelled);
    socket.on('payment-confirmed', handlePaymentConfirmed);
    socket.on('review-submitted', handleReviewSubmitted);

    return () => {
      socket.off('order-status-changed', handleOrderStatusChange);
      socket.off('order-placed', handleNewOrder);
      socket.off('order-cancelled', handleOrderCancelled);
      socket.off('payment-confirmed', handlePaymentConfirmed);
      socket.off('review-submitted', handleReviewSubmitted);
    };
  }, [socket, status, fetchOrders]);

  const csv = useMemo(() => {
    const headers = ['OrderNumber','Tailor','Service','Amount','Status','Date'];
    const rows = orders.map(o => [
      o.orderNumber,
      o.tailorId?.businessName || '',
      o.serviceId?.name || '',
      o.pricing?.totalAmount ?? '',
      o.status,
      new Date(o.createdAt).toISOString(),
    ]);
    return [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  }, [orders]);

  const downloadCsv = () => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Order History</h1>
          <div className="card mb-4 p-4 flex items-center gap-4">
            <label className="text-sm text-gray-600">Filter by status</label>
            <select className="input-field max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Orders</option>
              <option value="pending">Yet to Confirm</option>
              <option value="accepted">Accepted</option>
              <option value="confirmed">Confirmed</option>
              <option value="in-progress">In Progress</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <div className="flex-1" />
            <button onClick={downloadCsv} className="btn-secondary">Export CSV</button>
          </div>
          <div className="card">
            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : orders.length === 0 ? (
              <p className="text-center py-12 text-gray-500">No orders found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tailor</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td className="px-4 py-3 text-sm">{order.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{order.tailorId?.businessName}</td>
                        <td className="px-4 py-3 text-sm">{order.serviceId?.name}</td>
                        <td className="px-4 py-3 text-sm">${order.pricing?.totalAmount}</td>
                        <td className="px-4 py-3">
                          <span className={`badge badge-${getStatusColor(order.status)}`}>
                            {getStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Link to={`/customer/orders/${order._id}`} className="text-black hover:text-black text-sm">
                              View
                            </Link>
                            <button
                              onClick={() => startChat(order)}
                              disabled={chatLoading[order._id]}
                              className="text-black hover:text-black text-sm flex items-center gap-1"
                              title="Message Tailor"
                            >
                              <FiMessageCircle size={16} />
                              <span className="hidden sm:inline">Chat</span>
                            </button>
                          </div>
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

export default OrderHistory;


