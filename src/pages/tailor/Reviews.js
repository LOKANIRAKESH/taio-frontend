import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiStar, FiMessageSquare, FiPackage, FiCheckCircle, FiThumbsUp } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Reviews = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [respondingTo, setRespondingTo] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [submittingResponse, setSubmittingResponse] = useState(false);
  const [editingResponse, setEditingResponse] = useState(null);
  const [editResponseText, setEditResponseText] = useState('');

  useEffect(() => {
    fetchReviews();
  }, []);

  // Listen for new reviews and responses via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleNewReview = (data) => {
      console.log('New review received:', data);
      fetchReviews();
      toast.success(`⭐ New review received! Rating: ${data.rating}/5 stars`, {
        duration: 5000,
        icon: '⭐',
      });
    };

    const handleReviewStatusChanged = (data) => {
      console.log('Review status changed:', data);
      setReviews(prevReviews => 
        prevReviews.map(review => 
          review._id === data.reviewId 
            ? { ...review, status: data.status }
            : review
        )
      );
    };

    const handleResponseSubmitted = (data) => {
      console.log('Response submitted:', data);
      fetchReviews();
      setRespondingTo(null);
      setResponseText('');
      toast.success('Response submitted successfully!', { duration: 4000 });
    };

    const handleResponseUpdated = (data) => {
      console.log('Response updated:', data);
      fetchReviews();
      setEditingResponse(null);
      setEditResponseText('');
      toast.success('Response updated successfully!', { duration: 4000 });
    };

    socket.on('new-review', handleNewReview);
    socket.on('review-status-changed', handleReviewStatusChanged);
    socket.on('tailor-response-submitted', handleResponseSubmitted);
    socket.on('tailor-response-updated', handleResponseUpdated);

    return () => {
      socket.off('new-review', handleNewReview);
      socket.off('review-status-changed', handleReviewStatusChanged);
      socket.off('tailor-response-submitted', handleResponseSubmitted);
      socket.off('tailor-response-updated', handleResponseUpdated);
    };
  }, [socket]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      // Get tailor's reviews
      const tailorResponse = await api.get('/tailors/profile');
      const tailorId = tailorResponse.data.tailor._id;
      
      const response = await api.get(`/reviews/tailor/${tailorId}?limit=50`);
      setReviews(response.data.reviews);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitResponse = async (reviewId) => {
    if (!responseText.trim()) {
      toast.error('Please enter a response');
      return;
    }

    if (responseText.length > 1000) {
      toast.error('Response must be less than 1000 characters');
      return;
    }

    setSubmittingResponse(true);
    try {
      await api.post(`/reviews/${reviewId}/response`, {
        response: responseText.trim()
      });
      // Socket event will handle the update
    } catch (error) {
      console.error('Failed to submit response:', error);
      toast.error(error.response?.data?.message || 'Failed to submit response');
    } finally {
      setSubmittingResponse(false);
    }
  };

  const handleUpdateResponse = async (reviewId) => {
    if (!editResponseText.trim()) {
      toast.error('Please enter a response');
      return;
    }

    if (editResponseText.length > 1000) {
      toast.error('Response must be less than 1000 characters');
      return;
    }

    try {
      await api.put(`/reviews/${reviewId}/response`, {
        response: editResponseText.trim()
      });
      // Socket event will handle the update
    } catch (error) {
      console.error('Failed to update response:', error);
      toast.error(error.response?.data?.message || 'Failed to update response');
    }
  };

  const handleDeleteResponse = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this response?')) return;

    try {
      await api.delete(`/reviews/${reviewId}/response`);
      fetchReviews();
      toast.success('Response deleted successfully');
    } catch (error) {
      console.error('Failed to delete response:', error);
      toast.error(error.response?.data?.message || 'Failed to delete response');
    }
  };

  const startResponding = (review) => {
    setRespondingTo(review._id);
    setResponseText('');
  };

  const startEditingResponse = (review) => {
    setEditingResponse(review._id);
    setEditResponseText(review.tailorResponse?.response || '');
  };

  const cancelResponse = () => {
    setRespondingTo(null);
    setResponseText('');
  };

  const cancelEdit = () => {
    setEditingResponse(null);
    setEditResponseText('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Customer Reviews</h1>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="card">
              <div className="text-center py-12">
                <FiStar className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500 mb-4">No reviews yet</p>
                <p className="text-sm text-gray-400">Reviews from customers will appear here</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review._id} className="card">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2 flex-wrap">
                        <h3 className="text-lg font-semibold">{review.customerId?.name || 'Customer'}</h3>
                        <div className="flex items-center">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FiStar
                              key={star}
                              className={star <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
                            />
                          ))}
                        </div>
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <FiCheckCircle className="mr-1" size={12} />
                            Verified Purchase
                          </span>
                        )}
                        <Link
                          to={`/tailor/orders/${review.orderId?._id}`}
                          className="text-sm text-black hover:text-black flex items-center"
                        >
                          <FiPackage className="mr-1" />
                          {review.orderId?.orderNumber}
                        </Link>
                      </div>
                      {review.comment && (
                        <p className="text-gray-700 mb-3">{review.comment}</p>
                      )}
                      <p className="text-sm text-gray-500">
                        {format(new Date(review.createdAt), 'MMMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  {/* Existing Response */}
                  {review.tailorResponse && review.tailorResponse.response && editingResponse !== review._id && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-semibold text-blue-700">Your Response</p>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => startEditingResponse(review)}
                            className="text-sm text-blue-600 hover:text-blue-800"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteResponse(review._id)}
                            className="text-sm text-red-600 hover:text-red-800"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700">{review.tailorResponse.response}</p>
                      {review.tailorResponse.respondedAt && (
                        <p className="text-xs text-gray-500 mt-2">
                          {format(new Date(review.tailorResponse.respondedAt), 'MMM dd, yyyy')}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Edit Response Form */}
                  {editingResponse === review._id && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Edit Response
                      </label>
                      <textarea
                        className="input-field w-full"
                        rows="4"
                        value={editResponseText}
                        onChange={(e) => setEditResponseText(e.target.value)}
                        placeholder="Type your response here..."
                        maxLength={1000}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {editResponseText.length}/1000 characters
                      </p>
                      <div className="flex space-x-2 mt-3">
                        <button
                          onClick={() => handleUpdateResponse(review._id)}
                          className="btn-primary"
                        >
                          Update Response
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* New Response Form */}
                  {!review.tailorResponse?.response && respondingTo === review._id && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg border-l-4 border-gray-400">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Respond to Review
                      </label>
                      <textarea
                        className="input-field w-full"
                        rows="4"
                        value={responseText}
                        onChange={(e) => setResponseText(e.target.value)}
                        placeholder="Thank the customer for their feedback..."
                        maxLength={1000}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {responseText.length}/1000 characters
                      </p>
                      <div className="flex space-x-2 mt-3">
                        <button
                          onClick={() => handleSubmitResponse(review._id)}
                          disabled={submittingResponse || !responseText.trim()}
                          className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {submittingResponse ? 'Submitting...' : 'Submit Response'}
                        </button>
                        <button
                          onClick={cancelResponse}
                          className="btn-secondary"
                          disabled={submittingResponse}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Response Button */}
                  {!review.tailorResponse?.response && respondingTo !== review._id && (
                    <div className="mt-4">
                      <button
                        onClick={() => startResponding(review)}
                        className="btn-primary flex items-center space-x-2"
                      >
                        <FiMessageSquare />
                        <span>Respond to Review</span>
                      </button>
                    </div>
                  )}

                  {/* Helpful Votes Display */}
                  {review.helpfulCount > 0 && (
                    <div className="mt-3 flex items-center space-x-1 text-sm text-gray-500">
                      <FiThumbsUp />
                      <span>{review.helpfulCount} {review.helpfulCount === 1 ? 'person found' : 'people found'} this helpful</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Reviews;


