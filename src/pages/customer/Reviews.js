import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiStar, FiEdit2, FiTrash2, FiPackage, FiThumbsUp, FiCheckCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const Reviews = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [editForm, setEditForm] = useState({ rating: 5, comment: '' });
  const [helpfulVotes, setHelpfulVotes] = useState({}); // Track which reviews user marked as helpful

  useEffect(() => {
    fetchReviews();
  }, []);

  // Listen for review submission confirmation via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleReviewSubmitted = (data) => {
      console.log('Review submitted confirmation received:', data);
      
      // Refresh reviews to show new/updated review
      fetchReviews();
      
      toast.success(`✅ Review for Order #${data.orderNumber} submitted successfully!`, {
        duration: 4000,
        icon: '⭐',
      });
    };

    const handleRatingUpdated = (data) => {
      console.log('Rating updated for tailor:', data);
      
      // Refresh reviews if a tailor's rating was updated
      fetchReviews();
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
      
      if (data.status === 'approved') {
        toast.success('Your review has been approved!', { duration: 4000 });
      } else if (data.status === 'rejected') {
        toast.error('Your review was rejected. Please check the moderation notes.', { duration: 5000 });
      }
    };

    const handleTailorResponded = (data) => {
      console.log('Tailor responded to review:', data);
      setReviews(prevReviews => 
        prevReviews.map(review => 
          review._id === data.reviewId 
            ? { 
                ...review, 
                tailorResponse: {
                  response: data.response,
                  respondedAt: data.respondedAt
                }
              }
            : review
        )
      );
      toast.info('The tailor has responded to your review!', { duration: 5000 });
    };

    const handleReviewHelpfulVoted = (data) => {
      console.log('Review helpful voted:', data);
      setReviews(prevReviews => 
        prevReviews.map(review => 
          review._id === data.reviewId 
            ? { ...review, helpfulCount: data.helpfulCount }
            : review
        )
      );
    };

    socket.on('review-submitted', handleReviewSubmitted);
    socket.on('rating-updated', handleRatingUpdated);
    socket.on('review-status-changed', handleReviewStatusChanged);
    socket.on('tailor-responded', handleTailorResponded);
    socket.on('review-helpful-voted', handleReviewHelpfulVoted);

    return () => {
      socket.off('review-submitted', handleReviewSubmitted);
      socket.off('rating-updated', handleRatingUpdated);
      socket.off('review-status-changed', handleReviewStatusChanged);
      socket.off('tailor-responded', handleTailorResponded);
      socket.off('review-helpful-voted', handleReviewHelpfulVoted);
    };
  }, [socket]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await api.get('/customers/reviews');
      const reviewsData = response.data.reviews;
      setReviews(reviewsData);
      
      // Track which reviews user has marked as helpful
      const helpfulMap = {};
      reviewsData.forEach(review => {
        if (review.helpfulVotes && review.helpfulVotes.some(vote => vote.toString() === user?._id)) {
          helpfulMap[review._id] = true;
        }
      });
      setHelpfulVotes(helpfulMap);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (review) => {
    setEditingReview(review._id);
    setEditForm({ rating: review.rating, comment: review.comment || '' });
  };

  const handleUpdate = async (reviewId) => {
    try {
      await api.put(`/reviews/${reviewId}`, editForm);
      toast.success('Review updated successfully');
      setEditingReview(null);
      fetchReviews();
    } catch (error) {
      toast.error('Failed to update review');
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;

    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted');
      fetchReviews();
    } catch (error) {
      toast.error('Failed to delete review');
    }
  };

  const handleHelpfulVote = async (reviewId, isHelpful) => {
    try {
      if (isHelpful) {
        await api.post(`/reviews/${reviewId}/helpful`);
        setHelpfulVotes(prev => ({ ...prev, [reviewId]: true }));
        toast.success('Marked as helpful');
      } else {
        await api.delete(`/reviews/${reviewId}/helpful`);
        setHelpfulVotes(prev => {
          const newVotes = { ...prev };
          delete newVotes[reviewId];
          return newVotes;
        });
        toast.success('Removed helpful vote');
      }
      fetchReviews();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update helpful vote');
    }
  };

  const canEditReview = (review) => {
    if (!review.editableUntil) return true;
    const editableUntil = new Date(review.editableUntil);
    const now = new Date();
    return now <= editableUntil;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">My Reviews</h1>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
            </div>
          ) : reviews.length === 0 ? (
            <div className="card">
              <div className="text-center py-12">
                <FiStar className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500 mb-4">You haven't submitted any reviews yet</p>
                <Link to="/customer/orders" className="text-black hover:text-black">
                  View your orders to leave a review
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review._id} className="card">
                  {editingReview === review._id ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rating
                        </label>
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditForm({ ...editForm, rating: star })}
                              className="text-2xl"
                            >
                              <FiStar
                                className={star <= editForm.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Comment
                        </label>
                        <textarea
                          className="input-field"
                          rows="4"
                          value={editForm.comment}
                          onChange={(e) => setEditForm({ ...editForm, comment: e.target.value })}
                        />
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleUpdate(review._id)}
                          className="btn-primary"
                          disabled={!canEditReview(review)}
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingReview(null)}
                          className="btn-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                      {!canEditReview(review) && (
                        <p className="text-sm text-red-600">
                          ⚠️ Review editing window has expired. Reviews can only be edited within 7 days of creation.
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2 flex-wrap">
                            <h3 className="text-lg font-semibold">{review.tailorId?.businessName}</h3>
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
                            {/* Review Status Badge */}
                            {review.status && review.status !== 'approved' && (
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                review.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                review.status === 'rejected' ? 'bg-red-100 text-red-800' :
                                review.status === 'hidden' ? 'bg-gray-100 text-gray-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {review.status === 'pending' && '⏳ Pending'}
                                {review.status === 'rejected' && '❌ Rejected'}
                                {review.status === 'hidden' && '👁️ Hidden'}
                              </span>
                            )}
                            <Link
                              to={`/customer/orders/${review.orderId?._id}`}
                              className="text-sm text-black hover:text-black flex items-center"
                            >
                              <FiPackage className="mr-1" />
                              {review.orderId?.orderNumber}
                            </Link>
                          </div>
                          {review.comment && (
                            <p className="text-gray-700 mb-2">{review.comment}</p>
                          )}
                          
                          {/* Tailor Response */}
                          {review.tailorResponse && review.tailorResponse.response && (
                            <div className="mt-4 p-4 bg-gray-50 rounded-lg border-l-4 border-blue-500">
                              <div className="flex items-center justify-between mb-2">
                                <p className="text-sm font-semibold text-gray-700">
                                  Response from {review.tailorId?.businessName}
                                </p>
                                {review.tailorResponse.respondedAt && (
                                  <p className="text-xs text-gray-500">
                                    {format(new Date(review.tailorResponse.respondedAt), 'MMM dd, yyyy')}
                                  </p>
                                )}
                              </div>
                              <p className="text-sm text-gray-700">{review.tailorResponse.response}</p>
                            </div>
                          )}

                          <div className="flex items-center justify-between mt-3">
                            <p className="text-sm text-gray-500">
                              {format(new Date(review.createdAt), 'MMMM dd, yyyy')}
                              {review.editableUntil && canEditReview(review) && (
                                <span className="ml-2 text-blue-600">
                                  • Editable until {format(new Date(review.editableUntil), 'MMM dd, yyyy')}
                                </span>
                              )}
                            </p>
                            
                            {/* Helpful Votes */}
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleHelpfulVote(review._id, !helpfulVotes[review._id])}
                                className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm transition-colors ${
                                  helpfulVotes[review._id]
                                    ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                                title={helpfulVotes[review._id] ? 'Remove helpful vote' : 'Mark as helpful'}
                              >
                                <FiThumbsUp className={helpfulVotes[review._id] ? 'fill-current' : ''} />
                                <span>{review.helpfulCount || 0}</span>
                                <span className="text-xs">Helpful</span>
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          {canEditReview(review) && (
                            <button
                              onClick={() => handleEdit(review)}
                              className="text-black hover:text-black"
                              title="Edit review"
                            >
                              <FiEdit2 />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(review._id)}
                            className="text-black hover:text-red-700"
                            title="Delete review"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </div>
                    </>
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


