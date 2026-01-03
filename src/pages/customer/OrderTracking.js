import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiPackage, FiClock, FiCheckCircle, FiXCircle, FiMapPin, FiDollarSign, FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { getStatusMessage, getStatusLabel, getStatusColor, canCancelOrder, isCancelledStatus } from '../../utils/orderStatus';

const OrderTracking = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [order, setOrder] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const response = await api.get(`/customers/orders/${id}/timeline`);
      setOrder(response.data.order);
      setTimeline(response.data.timeline);
    } catch (error) {
      console.error('Failed to fetch order:', error);
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  // Listen for real-time order status updates via Socket.io
  useEffect(() => {
    if (!socket || !id) return;

    const handleStatusChange = (data) => {
      const orderIdMatch = data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id;
      
      if (orderIdMatch) {
        console.log('Order status changed in OrderTracking:', data);
        
        // Update order immediately
        setOrder(prevOrder => {
          if (!prevOrder) return prevOrder;
          return {
            ...prevOrder,
            status: data.status,
            cancelledBy: data.cancelledBy
          };
        });

        // Show notification using status utility
        const message = getStatusMessage(data.status);
        toast.info(message, {
          duration: 5000,
        });

        // Refresh to get latest timeline
        fetchOrder();
      }
    };

    const handleOrderCancelled = (data) => {
      const orderIdMatch = data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id;
      
      if (orderIdMatch) {
        console.log('Order cancelled in OrderTracking:', data);
        
        setOrder(prevOrder => {
          if (!prevOrder) return prevOrder;
          return {
            ...prevOrder,
            status: data.status || 'cancelled',
            cancelledBy: data.cancelledBy || 'tailor',
            cancellationReason: data.reason || data.cancellationReason
          };
        });

        toast.error(`Order #${data.orderNumber || ''} has been cancelled${data.cancellationReason ? `: ${data.cancellationReason}` : ''}`, {
          duration: 6000,
        });

        // Refresh to get latest data
        fetchOrder();
      }
    };

    const handlePaymentConfirmed = (data) => {
      const orderIdMatch = data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id;
      
      if (orderIdMatch) {
        console.log('Payment confirmed in OrderTracking:', data);
        
        // Update order status immediately if delivered
        if (data.orderStatus === 'delivered') {
          setOrder(prevOrder => {
            if (!prevOrder) return prevOrder;
            return {
              ...prevOrder,
              status: 'delivered',
              paymentStatus: 'fully-paid'
            };
          });
          
          // Refresh to get latest timeline
          fetchOrder();
          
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
      }
    };

    const handleReviewSubmitted = (data) => {
      const orderIdMatch = data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id;
      
      if (orderIdMatch) {
        console.log('Review submitted in OrderTracking:', data);
        
        // Update order to show review has been submitted
        setOrder(prevOrder => {
          if (!prevOrder) return prevOrder;
          return {
            ...prevOrder,
            hasReview: true
          };
        });
        
        toast.success(`⭐ Review for Order #${data.orderNumber || ''} submitted successfully!`, {
          duration: 4000,
          icon: '✅',
        });
        
        // Refresh order to get updated data
        fetchOrder();
      }
    };

    socket.on('order-status-changed', handleStatusChange);
    socket.on('order-cancelled', handleOrderCancelled);
    socket.on('payment-confirmed', handlePaymentConfirmed);
    socket.on('review-submitted', handleReviewSubmitted);
    socket.on('new-notification', (notification) => {
      if (notification.type === 'order' && notification.relatedId === id) {
        // Refresh order when notification received
        fetchOrder();
      }
    });

    return () => {
      socket.off('order-status-changed', handleStatusChange);
      socket.off('order-cancelled', handleOrderCancelled);
      socket.off('payment-confirmed', handlePaymentConfirmed);
      socket.off('review-submitted', handleReviewSubmitted);
    };
  }, [socket, id]);

  const cancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.put(`/orders/${id}/cancel`, { reason: 'Cancelled by customer' });
      toast.success('Order cancelled');
      fetchOrder();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to cancel');
    }
  };

  const handleMakePayment = async () => {
    if (!order) return;
    
    const amountDue = (order.pricing?.totalAmount || order.pricing?.servicePrice || 0) - (order.pricing?.advancePaid || 0);
    if (amountDue <= 0) {
      toast.error('No payment due');
      return;
    }

    setProcessingPayment(true);
    const toastId = toast.loading('Processing payment...');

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
        
        // Refresh order to get updated status
        setTimeout(() => {
          fetchOrder();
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
      setProcessingPayment(false);
    }
  };

  const startChat = async () => {
    if (!order || !order.tailorId) {
      toast.error('Order information not available');
      return;
    }

    setChatLoading(true);
    try {
      // Get tailor's user ID - try different paths
      let tailorUserId = null;
      
      if (order.tailorId?.userId) {
        tailorUserId = typeof order.tailorId.userId === 'object' 
          ? (order.tailorId.userId._id || order.tailorId.userId) 
          : order.tailorId.userId;
      } else if (order.tailorId?.userId?._id) {
        tailorUserId = order.tailorId.userId._id;
      }
      
      if (!tailorUserId) {
        // Fallback: Fetch tailor details
        try {
          const tailorRes = await api.get(`/customers/tailors/${order.tailorId._id || order.tailorId}`);
          const tailor = tailorRes.data?.tailor;
          if (tailor?.userId) {
            tailorUserId = typeof tailor.userId === 'object' ? tailor.userId._id : tailor.userId;
          }
        } catch (fetchError) {
          console.error('Failed to fetch tailor details:', fetchError);
        }
      }
      
      if (!tailorUserId) {
        toast.error('Cannot find tailor information. Please contact support.');
        return;
      }

      const participantId = typeof tailorUserId === 'object' ? tailorUserId._id : tailorUserId;
      
      // Create or get existing conversation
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
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <div className="flex flex-grow">
          <Sidebar user={user} />
          <main className="flex-grow ml-64 p-8">
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <div className="flex flex-grow">
          <Sidebar user={user} />
          <main className="flex-grow ml-64 p-8">
            <div className="card text-center py-12">
              <p className="text-gray-500">Order not found</p>
              <Link to="/customer/orders" className="btn-primary mt-4 inline-block">
                Back to Orders
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Order Tracking</h1>
                <p className="text-gray-600">Order #{order.orderNumber}</p>
              </div>
              {canCancelOrder(order.status) && (
                <button onClick={cancelOrder} className="btn-danger">
                  Cancel Order
                </button>
              )}
            </div>

            {/* Order Summary */}
            <div className="card mb-6">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-start space-x-3">
                  <FiPackage className="text-black mt-1" size={20} />
                  <div>
                    <p className="text-sm text-gray-600">Service</p>
                    <p className="font-semibold">{order.serviceId?.name}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <FiDollarSign className="text-black mt-1" size={20} />
                  <div>
                    <p className="text-sm text-gray-600">Total Amount</p>
                    <p className="font-semibold">${order.pricing?.totalAmount?.toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="text-black mt-1">
                    <span className="text-xs">👔</span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Tailor</p>
                    <p className="font-semibold">{order.tailorId?.businessName}</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <FiClock className="text-black mt-1" size={20} />
                  <div>
                    <p className="text-sm text-gray-600">Delivery Date</p>
                    <p className="font-semibold">
                      {order.deliveryDate ? format(new Date(order.deliveryDate), 'MMM dd, yyyy') : 'Not set'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="card mb-6">
              <h2 className="text-xl font-semibold mb-4">Order Status Timeline</h2>
              <div className="space-y-4">
                {timeline.map((step, index) => (
                  <div key={step.status} className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      {step.completed ? (
                        <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center">
                          <FiCheckCircle className="text-white" size={20} />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                          <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 pb-4 border-b border-gray-200 last:border-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className={`font-semibold ${step.completed ? 'text-gray-900' : 'text-gray-400'}`}>
                            {step.label}
                          </p>
                          {step.date && (
                            <p className="text-sm text-gray-500 mt-1">
                              {format(new Date(step.date), 'MMM dd, yyyy h:mm a')}
                            </p>
                          )}
                        </div>
                        {step.completed && (
                          <span className="badge badge-success text-xs">Completed</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Details */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Order Details</h2>
              <div className="space-y-4">
                {order.specialInstructions && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Special Instructions</p>
                    <p className="text-gray-700">{order.specialInstructions}</p>
                  </div>
                )}
                {order.fabric && (order.fabric.name || order.fabric.color) && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1">Fabric Details</p>
                    <div className="text-gray-700">
                      {order.fabric.name && <span>Name: {order.fabric.name}</span>}
                      {order.fabric.color && <span className="ml-4">Color: {order.fabric.color}</span>}
                    </div>
                  </div>
                )}
                {order.deliveryAddress && order.deliveryAddress.street && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 mb-1 flex items-center">
                      <FiMapPin className="mr-1" />
                      Delivery Address
                    </p>
                    <p className="text-gray-700">
                      {order.deliveryAddress.street}
                      {order.deliveryAddress.city && `, ${order.deliveryAddress.city}`}
                      {order.deliveryAddress.state && `, ${order.deliveryAddress.state}`}
                      {order.deliveryAddress.zipCode && ` ${order.deliveryAddress.zipCode}`}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">Order Date</p>
                  <p className="text-gray-700">
                    {format(new Date(order.createdAt), 'MMMM dd, yyyy h:mm a')}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Section for Orders Ready for Payment */}
            {(order.status === 'ready_for_delivery' || order.status === 'ready' || order.status === 'accepted') && (
              <div className="card mb-6 bg-yellow-50 border-yellow-200">
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <FiDollarSign className="mr-2" />
                  Payment Required
                </h2>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Amount Due</p>
                    <p className="text-2xl font-bold text-yellow-900">
                      ${((order.pricing?.totalAmount || order.pricing?.servicePrice || 0) - (order.pricing?.advancePaid || 0)).toFixed(2)}
                    </p>
                    {order.pricing?.advancePaid > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        Advance paid: ${order.pricing.advancePaid.toFixed(2)}
                      </p>
                    )}
                  </div>
                  <div className="relative inline-block text-left">
                    <details className="dropdown">
                      <summary className={`btn-primary text-lg px-6 py-3 flex items-center space-x-2 ${processingPayment ? 'opacity-70 cursor-not-allowed' : ''}`}
                               disabled={processingPayment}>
                        {processingPayment ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            <span>Processing...</span>
                          </>
                        ) : (
                          <>
                            <FiDollarSign />
                            <span>Make</span>
                          </>
                        )}
                      </summary>
                      <div className="absolute right-0 z-10 mt-2 w-48 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                        <div className="py-1">
                          <button
                            type="button"
                            onClick={async () => {
                              if (processingPayment) return;
                              const toastId = toast.loading(`Declining payment and cancelling Order #${order.orderNumber}...`);
                              try {
                                await api.put(`/orders/${order._id}/cancel`, { reason: 'Customer declined payment' });
                                toast.success('Order cancelled successfully', { id: toastId });
                              } catch (e) {
                                console.error(e);
                                toast.error(e.response?.data?.message || 'Failed to cancel order', { id: toastId });
                              }
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                          >
                            Decline Payment
                          </button>
                          <button
                            type="button"
                            onClick={handleMakePayment}
                            className="w-full text-left px-4 py-2 text-sm text-gray-900 hover:bg-gray-50"
                          >
                            Make Payment
                          </button>
                        </div>
                      </div>
                    </details>
                  </div>
                </div>
                <p className="text-xs text-yellow-700 mt-3">
                  💡 This is a mock payment system. No real money will be charged.
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex space-x-4 flex-wrap gap-4">
              <Link to="/customer/orders" className="btn-secondary">
                Back to Orders
              </Link>
              <button
                onClick={startChat}
                disabled={chatLoading}
                className="btn-primary flex items-center space-x-2"
              >
                <FiMessageCircle />
                <span>{chatLoading ? 'Opening...' : 'Message Tailor'}</span>
              </button>
              {(order.status === 'delivered' || order.status === 'order_closed') && (
                <Link to={`/customer/orders/${id}/review`} className="btn-primary">
                  Leave a Review
                </Link>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default OrderTracking;


