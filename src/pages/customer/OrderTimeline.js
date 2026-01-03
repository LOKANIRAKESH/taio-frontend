import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import OrderTimeline from '../../components/order/OrderTimeline';
import { FiPackage, FiDollarSign, FiMapPin, FiClock, FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { getStatusLabel, getStatusColor } from '../../utils/orderStatus';

const CustomerOrderTimeline = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    fetchOrderTimeline();
  }, [id]);

  const fetchOrderTimeline = async () => {
    try {
      const response = await api.get(`/customers/orders/${id}/timeline`);
      setOrder(response.data.order);
      setTimeline(response.data.timeline);
    } catch (error) {
      console.error('Failed to fetch order timeline:', error);
      toast.error('Failed to load order timeline');
    } finally {
      setLoading(false);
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
        window.location.href = `/chat?chatId=${chatId}`;
        toast.success('Chat opened');
      } else {
        window.location.href = '/chat';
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
            <div className="mb-6">
              <Link to="/customer/orders" className="btn-secondary mb-4 inline-flex items-center">
                ← Back to Orders
              </Link>
              <h1 className="text-3xl font-bold mb-2">Order Timeline</h1>
              <p className="text-gray-600">Order #{order.orderNumber}</p>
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
              <div className="mt-4 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Current Status</p>
                    <p className={`badge badge-${getStatusColor(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </p>
                  </div>
                  <button
                    onClick={startChat}
                    disabled={chatLoading}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <FiMessageCircle />
                    <span>{chatLoading ? 'Opening...' : 'Message Tailor'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Timeline */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Order Status Timeline</h2>
              {timeline.length > 0 ? (
                <OrderTimeline timeline={timeline} currentStatus={order.status} />
              ) : (
                <p className="text-gray-500 text-center py-8">No timeline data available</p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default CustomerOrderTimeline;