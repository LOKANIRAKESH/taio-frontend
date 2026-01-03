import React, { useEffect, useState, useCallback } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import toast from 'react-hot-toast';

const Earnings = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchEarnings = useCallback(async () => {
    try {
      const response = await api.get('/tailors/earnings');
      setEarnings(response.data.earnings);
    } catch (error) {
      console.error('Failed to fetch earnings:', error);
      toast.error('Failed to load earnings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  // Listen for real-time finance updates via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleFinanceUpdated = (data) => {
      console.log('Finance updated in Earnings:', data);
      
      // Refresh earnings data
      fetchEarnings();
      
      toast.success(`Payment of $${data.amount?.toFixed(2) || '0.00'} received! Earnings updated.`, {
        duration: 4000,
        icon: '💰',
      });
    };

    const handlePaymentReceived = (data) => {
      console.log('Payment received in Earnings:', data);
      
      // Update earnings immediately
      if (data.tailorEarnings) {
        setEarnings(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            total: data.tailorEarnings.newTotal,
            payments: [
              ...(prev.payments || []),
              {
                _id: data.paymentId,
                amount: data.amount,
                orderId: data.orderId,
                createdAt: new Date()
              }
            ]
          };
        });
      }
      
      // Also refresh to get complete data
      setTimeout(() => {
        fetchEarnings();
      }, 500);
    };

    const handleOrderCompleted = (data) => {
      console.log('Order completed in Earnings:', data);
      
      // Refresh earnings when order is completed
      fetchEarnings();
      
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
  }, [socket, fetchEarnings]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Earnings</h1>
          {loading ? (
            <div className="text-center py-12">Loading...</div>
          ) : (
            <div className="card mb-6">
              <h2 className="text-xl font-semibold mb-4">Total Earnings</h2>
              <p className="text-4xl font-bold text-black">${earnings?.total?.toLocaleString() || 0}</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Earnings;


