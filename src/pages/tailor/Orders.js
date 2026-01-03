import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiMessageCircle, FiCalendar, FiDollarSign } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { getStatusLabel, getStatusColor } from '../../utils/orderStatus';

const TailorOrders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [chatLoading, setChatLoading] = useState({});

  const startChat = async (order) => {
    if (!order || !order.customerId) {
      toast.error('Order information not available');
      return;
    }

    setChatLoading({ ...chatLoading, [order._id]: true });
    try {
      const customerId = order.customerId?._id || order.customerId;
      if (!customerId) {
        toast.error('Cannot find customer information');
        return;
      }

      const participantId = typeof customerId === 'object' ? customerId._id : customerId;
      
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

  const csv = useMemo(() => {
    const headers = ['OrderNumber','Customer','Service','Amount','Status','Date'];
    const rows = orders.map(o => [
      o.orderNumber,
      o.customerId?.name || '',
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
    a.download = 'tailor-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (status) params.status = status;
      const response = await api.get('/tailors/orders', { params });
      
      // Ensure we have orders array
      if (response.data && response.data.success !== false) {
        setOrders(response.data.orders || []);
      } else {
        setOrders([]);
        if (response.data?.message) {
          toast.error(response.data.message);
        }
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      const errorMessage = error.response?.data?.message || 'Failed to load orders';
      toast.error(errorMessage);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Listen for real-time order notifications and status updates
  useEffect(() => {
    if (!socket) return;

    const handleNewOrder = (orderData) => {
      console.log('New order received via Socket.io:', orderData);
      
      // Show prominent toast notification for new order with details
      const measurementInfo = orderData.measurements 
        ? `Measurements: ${Object.keys(orderData.measurements).length} provided` 
        : '';
      
      const notificationMessage = `🎉 New Order Received!

Order #: ${orderData.orderNumber}
Customer: ${orderData.customerName}
Service: ${orderData.serviceName}
Amount: $${orderData.amount?.toFixed(2) || '0.00'}${measurementInfo ? `
${measurementInfo}` : ''}`;
      
      toast.success(notificationMessage, {
        duration: 8000,
        position: 'top-right',
        style: {
          minWidth: '300px',
          whiteSpace: 'pre-line',
        },
      });
      
      // Refresh orders list immediately to show the new order
      fetchOrders();
    };

    const handleNewNotification = (notification) => {
      // Show notification badge update
      if (notification.type === 'order') {
        toast.info(notification.message || 'New order notification', {
          duration: 4000,
        });
      }
    };

    const handleStatusChange = () => {
      // Refresh orders when status changes
      fetchOrders();
    };
    
    socket.on('new-order', handleNewOrder);
    socket.on('new-notification', handleNewNotification);
    socket.on('order-status-changed', handleStatusChange);
    
    return () => {
      socket.off('new-order', handleNewOrder);
      socket.off('new-notification', handleNewNotification);
      socket.off('order-status-changed', handleStatusChange);
    };
  }, [socket, fetchOrders]);

  const updateStatus = async (orderId, newStatus, cancellationReason = '', additionalData = {}) => {
    try {
      const payload = { 
        status: newStatus,
        cancellationReason,
        ...additionalData
      };
      
      const response = await api.put(`/tailors/orders/${orderId}/status`, payload);
      
      const statusMessages = {
        'accepted': 'Order accepted',
        'confirmed': 'Order confirmed',
        'in-progress': 'Order marked as in progress',
        'delivered': 'Order marked as delivered',
        'cancelled': 'Order cancelled',
        'cancelled_by_tailor': 'Order cancelled',
        'ready_for_delivery': 'Order marked as ready for delivery',
        'in_production': 'Order marked as in production',
        'fitting_scheduled': 'Fitting scheduled',
        'fit_approved': 'Fit approved',
        'design_confirmed': 'Design confirmed',
        'quote_sent': 'Quote sent',
        'quote_accepted': 'Quote accepted',
        'materials_ready': 'Materials ready',
        'advance_paid': 'Advance payment received',
        'balance_paid': 'Balance payment received',
        'order_closed': 'Order closed',
        'on_hold': 'Order put on hold',
        'alteration_in_progress': 'Alteration in progress',
        'post_delivery_alteration': 'Post-delivery alteration requested'
      };
      
      toast.success(statusMessages[newStatus] || 'Status updated');
      fetchOrders();
      return response.data;
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update status');
      throw e;
    }
  };

  // Function to handle status change from dropdown
  const handleStatusChange = async (orderId, event) => {
    const newStatus = event.target.value;
    if (!newStatus) return;
    
    try {
      if (newStatus === 'cancelled') {
        const reason = prompt('Please provide a reason for cancellation (optional):');
        if (reason !== null) { // User didn't cancel the prompt
          await updateStatus(orderId, 'cancelled_by_tailor', reason);
        }
      } else if (newStatus === 'fitting_scheduled') {
        const dateStr = prompt('Please enter fitting date (YYYY-MM-DD):');
        if (dateStr !== null) {
          const fittingDate = new Date(dateStr);
          if (isNaN(fittingDate.getTime())) {
            toast.error('Invalid date format');
            return;
          }
          await updateStatus(orderId, newStatus, '', { fittingDate });
        }
      } else if (newStatus === 'delivered') {
        const dateStr = prompt('Please enter delivery date (YYYY-MM-DD):');
        if (dateStr !== null) {
          const actualDeliveryDate = new Date(dateStr);
          if (isNaN(actualDeliveryDate.getTime())) {
            toast.error('Invalid date format');
            return;
          }
          await updateStatus(orderId, newStatus, '', { actualDeliveryDate });
        }
      } else {
        await updateStatus(orderId, newStatus);
      }
      event.target.value = ''; // Reset dropdown
    } catch (error) {
      console.error('Status update failed:', error);
    }
  };

  // Get available status options based on current status
  const getAvailableStatusOptions = (currentStatus) => {
    const statusOptions = {
      'inquiry_created': [
        { value: 'quote_sent', label: 'Send Quote' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'quote_sent': [
        { value: 'quote_accepted', label: 'Quote Accepted' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'quote_accepted': [
        { value: 'design_confirmed', label: 'Confirm Design' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'design_confirmed': [
        { value: 'advance_paid', label: 'Advance Paid' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'advance_paid': [
        { value: 'materials_ready', label: 'Materials Ready' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'materials_ready': [
        { value: 'in_production', label: 'Start Production' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'in_production': [
        { value: 'fitting_scheduled', label: 'Schedule Fitting' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'fitting_scheduled': [
        { value: 'alteration_in_progress', label: 'Start Alteration' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'alteration_in_progress': [
        { value: 'fit_approved', label: 'Fit Approved' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'fit_approved': [
        { value: 'ready_for_delivery', label: 'Ready for Delivery' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'ready_for_delivery': [
        { value: 'balance_paid', label: 'Balance Paid' },
        { value: 'delivered', label: 'Mark Delivered' },
        { value: 'on_hold', label: 'Put on Hold' }
      ],
      'balance_paid': [
        { value: 'delivered', label: 'Mark Delivered' }
      ],
      'delivered': [
        { value: 'post_delivery_alteration', label: 'Post-Delivery Alteration' },
        { value: 'order_closed', label: 'Close Order' }
      ],
      'post_delivery_alteration': [
        { value: 'order_closed', label: 'Close Order' }
      ],
      'on_hold': [
        { value: 'in_production', label: 'Resume Production' },
        { value: 'materials_ready', label: 'Materials Ready' },
        { value: 'design_confirmed', label: 'Design Confirmed' }
      ]
    };

    // Legacy status options for backward compatibility
    const legacyOptions = {
      'pending': [
        { value: 'accepted', label: 'Accept Order' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'accepted': [
        { value: 'confirmed', label: 'Confirm' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'confirmed': [
        { value: 'in_production', label: 'Start Production' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'in_production': [
        { value: 'ready_for_delivery', label: 'Ready for Delivery' },
        { value: 'cancelled', label: 'Cancel Order' }
      ],
      'ready_for_delivery': [
        { value: 'delivered', label: 'Mark Delivered' },
        { value: 'cancelled', label: 'Cancel Order' }
      ]
    };

    return statusOptions[currentStatus] || legacyOptions[currentStatus] || [];
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Orders</h1>
          <div className="card mb-4 p-4 flex items-center gap-4">
            <label className="text-sm text-gray-600">Filter by status</label>
            <select className="input-field max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Orders</option>
              {/* New lifecycle statuses */}
              <option value="inquiry_created">Inquiry Created</option>
              <option value="quote_sent">Quote Sent</option>
              <option value="quote_accepted">Quote Accepted</option>
              <option value="design_confirmed">Design Confirmed</option>
              <option value="advance_paid">Advance Paid</option>
              <option value="materials_ready">Materials Ready</option>
              <option value="in_production">In Production</option>
              <option value="fitting_scheduled">Fitting Scheduled</option>
              <option value="alteration_in_progress">Alteration in Progress</option>
              <option value="fit_approved">Fit Approved</option>
              <option value="ready_for_delivery">Ready for Delivery</option>
              <option value="balance_paid">Balance Paid</option>
              <option value="delivered">Delivered</option>
              <option value="order_closed">Order Closed</option>
              <option value="post_delivery_alteration">Post-Delivery Alteration</option>
              <option value="cancelled">Cancelled</option>
              <option value="on_hold">On Hold</option>
              {/* Legacy options for backward compatibility */}
              <option value="pending">Yet to Confirm</option>
              <option value="accepted">Accepted</option>
              <option value="confirmed">Confirmed</option>
              <option value="in-progress">In Progress</option>
            </select>
            <div className="flex-1" />
            <button onClick={downloadCsv} className="btn-secondary">Export CSV</button>
          </div>
          <div className="card">
            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : orders.length === 0 ? (
              <p className="text-center py-12 text-gray-500">No orders yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order #</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td className="px-4 py-3 text-sm">{order.orderNumber}</td>
                        <td className="px-4 py-3 text-sm">{order.customerId?.name}</td>
                        <td className="px-4 py-3 text-sm">{order.serviceId?.name}</td>
                        <td className="px-4 py-3 text-sm">${order.pricing?.totalAmount?.toFixed(2) || '0.00'}</td>
                        <td className="px-4 py-3">
                          <span className={`badge badge-${getStatusColor(order.status)}`}>
                            {getStatusLabel(order.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <select 
                              className="input-field text-sm" 
                              defaultValue="" 
                              onChange={(e) => handleStatusChange(order._id, e)}
                            >
                              <option value="" disabled>Set status...</option>
                              {getAvailableStatusOptions(order.status).map(option => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                              {!['delivered', 'order_closed', 'cancelled', 'cancelled_by_tailor', 'cancelled_by_customer'].includes(order.status) && (
                                <option value="cancelled">Cancel Order</option>
                              )}
                              {order.status === 'on_hold' && (
                                <>
                                  <option value="in_production">Resume Production</option>
                                  <option value="materials_ready">Materials Ready</option>
                                  <option value="design_confirmed">Design Confirmed</option>
                                </>
                              )}
                            </select>
                            <button
                              onClick={() => startChat(order)}
                              disabled={chatLoading[order._id]}
                              className="btn-secondary text-sm flex items-center gap-1 px-2 py-1"
                              title="Message Customer"
                            >
                              <FiMessageCircle size={14} />
                              <span className="hidden sm:inline">Chat</span>
                            </button>
                            <Link 
                              to={`/tailor/orders/${order._id}/timeline`}
                              className="btn-secondary text-sm flex items-center gap-1 px-2 py-1"
                              title="View Timeline"
                            >
                              <FiCalendar size={14} />
                              <span className="hidden sm:inline">Timeline</span>
                            </Link>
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

export default TailorOrders;