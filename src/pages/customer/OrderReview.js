import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiStar, FiPackage, FiArrowLeft } from 'react-icons/fi';
import toast from 'react-hot-toast';

const OrderReview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hasExistingReview, setHasExistingReview] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [editingWindowExpired, setEditingWindowExpired] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Listen for review submission confirmation
  useEffect(() => {
    if (!socket) return;

    const handleReviewSubmitted = (data) => {
      if (data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id) {
        console.log('Review submitted confirmation:', data);
        const statusMessage = data.status === 'pending' 
          ? 'Review submitted and pending approval!'
          : `✅ Review submitted successfully! ${data.tailorName} has been notified.`;
        toast.success(statusMessage, {
          duration: 5000,
          icon: '⭐',
        });
        
        // Navigate back to order tracking after a short delay
        setTimeout(() => {
          navigate(`/customer/orders/${id}`);
        }, 2000);
      }
    };

    const handleReviewStatusChanged = (data) => {
      if (data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id) {
        console.log('Review status changed:', data);
        if (data.status === 'approved') {
          toast.success('Your review has been approved!', { duration: 4000 });
        } else if (data.status === 'rejected') {
          toast.error('Your review was rejected. Please check the moderation notes.', { duration: 5000 });
        }
        fetchOrder(); // Refresh to get updated review
      }
    };

    const handleReviewRejected = (data) => {
      if (data.orderId === id || data.orderId?._id === id || data.orderId?.toString() === id) {
        console.log('Review rejected:', data);
        toast.error(`Your review was rejected. ${data.moderationNotes ? `Reason: ${data.moderationNotes}` : ''}`, {
          duration: 6000,
        });
        fetchOrder(); // Refresh to get updated review
      }
    };

    socket.on('review-submitted', handleReviewSubmitted);
    socket.on('review-status-changed', handleReviewStatusChanged);
    socket.on('review-rejected', handleReviewRejected);

    return () => {
      socket.off('review-submitted', handleReviewSubmitted);
      socket.off('review-status-changed', handleReviewStatusChanged);
      socket.off('review-rejected', handleReviewRejected);
    };
  }, [socket, id, navigate]);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/customers/orders/${id}`);
      const orderData = response.data.order;
      setOrder(orderData);

      // Check if review already exists
      try {
        const reviewResponse = await api.get(`/customers/reviews`);
        const foundReview = reviewResponse.data.reviews.find(
          (r) => r.orderId?._id === id || r.orderId === id
        );
        if (foundReview) {
          setHasExistingReview(true);
          setExistingReview(foundReview);
          setRating(foundReview.rating);
          setComment(foundReview.comment || '');
          
          // Check if editing window has expired
          if (foundReview.editableUntil) {
            const editableUntil = new Date(foundReview.editableUntil);
            const now = new Date();
            if (now > editableUntil) {
              setEditingWindowExpired(true);
            }
          }
        }
      } catch (error) {
        // No existing review
      }
    } catch (error) {
      console.error('Failed to fetch order:', error);
      toast.error('Failed to load order details');
      navigate('/customer/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!rating || rating < 1 || rating > 5) {
      toast.error('Please select a rating between 1 and 5 stars');
      return;
    }

    if (!comment.trim()) {
      toast.error('Please provide a comment for your review');
      return;
    }

    // Check if order is delivered or closed (can review)
    const reviewableStatuses = ['delivered', 'order_closed'];
    if (!reviewableStatuses.includes(order.status)) {
      toast.error('You can only review delivered or closed orders');
      return;
    }

    // Check editing window if updating existing review
    if (hasExistingReview && existingReview) {
      if (existingReview.editableUntil) {
        const editableUntil = new Date(existingReview.editableUntil);
        const now = new Date();
        if (now > editableUntil) {
          toast.error('Review editing window has expired. Reviews can only be edited within 7 days of creation.');
          return;
        }
      }
    }

    setSubmitting(true);
    const toastId = toast.loading('Submitting review...');

    try {
      if (hasExistingReview) {
        // Update existing review
        const reviewResponse = await api.get(`/customers/reviews`);
        const existingReview = reviewResponse.data.reviews.find(
          (r) => r.orderId?._id === id || r.orderId === id
        );
        
        if (existingReview) {
          await api.put(`/reviews/${existingReview._id}`, { rating, comment });
          toast.success('Review updated successfully!', {
            id: toastId,
            duration: 4000,
            icon: '✅',
          });
        }
      } else {
        // Create new review
        await api.post('/reviews', {
          orderId: id,
          rating,
          comment
        });
        
        toast.success('Review submitted successfully!', {
          id: toastId,
          duration: 4000,
          icon: '⭐',
        });
      }

      // Wait for socket confirmation before navigating
      setTimeout(() => {
        navigate(`/customer/orders/${id}`);
      }, 1500);
    } catch (error) {
      console.error('Submit review error:', error);
      toast.error(error.response?.data?.message || 'Failed to submit review', {
        id: toastId,
        duration: 5000,
      });
    } finally {
      setSubmitting(false);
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

  // Check if order is delivered or closed (can review)
  const reviewableStatuses = ['delivered', 'order_closed'];
  if (!reviewableStatuses.includes(order.status)) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Header />
        <div className="flex flex-grow">
          <Sidebar user={user} />
          <main className="flex-grow ml-64 p-8">
            <div className="card text-center py-12">
              <p className="text-gray-500 mb-4">You can only review delivered or closed orders</p>
              <Link to={`/customer/orders/${id}`} className="btn-primary inline-block">
                Back to Order Tracking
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
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <Link
                to={`/customer/orders/${id}`}
                className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
              >
                <FiArrowLeft className="mr-2" />
                Back to Order Tracking
              </Link>
              <h1 className="text-3xl font-bold mb-2">
                {hasExistingReview ? 'Update Review' : 'Leave a Review'}
              </h1>
              <p className="text-gray-600">
                Order #{order.orderNumber} - {order.tailorId?.businessName}
              </p>
            </div>

            {/* Order Summary */}
            <div className="card mb-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <FiPackage className="mr-2" />
                Order Summary
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Service:</p>
                  <p className="font-semibold">{order.serviceId?.name}</p>
                </div>
                <div>
                  <p className="text-gray-600">Tailor:</p>
                  <p className="font-semibold">{order.tailorId?.businessName}</p>
                </div>
                <div>
                  <p className="text-gray-600">Amount:</p>
                  <p className="font-semibold">${order.pricing?.totalAmount?.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-gray-600">Status:</p>
                  <p className="font-semibold capitalize text-green-600">{order.status}</p>
                </div>
                {existingReview && existingReview.verifiedPurchase && (
                  <div className="col-span-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      ✓ Verified Purchase
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Review Status Alert */}
            {existingReview && existingReview.status && (
              <div className={`card mb-6 ${
                existingReview.status === 'pending' ? 'bg-yellow-50 border-yellow-200' :
                existingReview.status === 'rejected' ? 'bg-red-50 border-red-200' :
                existingReview.status === 'approved' ? 'bg-green-50 border-green-200' :
                'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">
                      {existingReview.status === 'pending' && '⏳ Review Pending Approval'}
                      {existingReview.status === 'rejected' && '❌ Review Rejected'}
                      {existingReview.status === 'approved' && '✅ Review Approved'}
                      {existingReview.status === 'hidden' && '👁️ Review Hidden'}
                    </p>
                    {existingReview.status === 'rejected' && existingReview.moderationNotes && (
                      <p className="text-sm text-gray-600 mt-1">
                        Reason: {existingReview.moderationNotes}
                      </p>
                    )}
                    {existingReview.status === 'pending' && (
                      <p className="text-sm text-gray-600 mt-1">
                        Your review is awaiting admin approval
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Editing Window Alert */}
            {hasExistingReview && existingReview && existingReview.editableUntil && (
              <div className={`card mb-6 ${
                editingWindowExpired ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'
              }`}>
                <p className="text-sm">
                  {editingWindowExpired ? (
                    <span className="text-red-800">
                      ⚠️ Review editing window has expired. Reviews can only be edited within 7 days of creation.
                    </span>
                  ) : (
                    <span className="text-blue-800">
                      📝 You can edit this review until {new Date(existingReview.editableUntil).toLocaleDateString()}
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* Review Form */}
            <form onSubmit={handleSubmit} className="card space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Rating <span className="text-red-500">*</span>
                </label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <FiStar
                        className={`text-4xl ${
                          star <= rating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  {rating === 5 && '⭐ Excellent!'}
                  {rating === 4 && '👍 Very Good'}
                  {rating === 3 && '👍 Good'}
                  {rating === 2 && '😐 Fair'}
                  {rating === 1 && '😞 Poor'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comment <span className="text-red-500">*</span>
                </label>
                <textarea
                  className="input-field"
                  rows="6"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with this tailor and service..."
                  required
                  maxLength={1000}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {comment.length}/1000 characters
                </p>
              </div>

              <div className="flex space-x-4 pt-4 border-t">
                <Link
                  to={`/customer/orders/${id}`}
                  className="btn-secondary flex-1"
                  disabled={submitting}
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting || !rating || !comment.trim() || editingWindowExpired}
                  className="btn-primary flex-1 flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <FiStar />
                      <span>{hasExistingReview ? 'Update Review' : 'Submit Review'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="text-xs text-gray-500 text-center mt-4 space-y-1">
              <p>💡 Your review will help other customers make informed decisions</p>
              {!hasExistingReview && (
                <p className="text-green-600">
                  ✓ This review will be marked as a verified purchase
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default OrderReview;

