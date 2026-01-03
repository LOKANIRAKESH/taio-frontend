import React, { useEffect, useState } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiStar, FiCheckCircle, FiXCircle, FiEye, FiEyeOff, FiFilter, FiRefreshCw, FiSearch, FiPackage, FiCheckCircle as FiCheck, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const AdminReviews = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState(null);
  const [selectedReviews, setSelectedReviews] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [moderationNotes, setModerationNotes] = useState('');

  // Filters
  const [filters, setFilters] = useState({
    status: '',
    isFlagged: '',
    verifiedPurchase: '',
    rating: '',
    tailorId: '',
    customerId: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20
  });

  useEffect(() => {
    fetchReviews();
  }, [filters]);

  // Listen for review updates via Socket.io
  useEffect(() => {
    if (!socket) return;

    const handleReviewPending = (data) => {
      console.log('New review pending:', data);
      fetchReviews();
      toast.info(`New review pending moderation: Order #${data.orderNumber}`, {
        duration: 5000,
      });
    };

    const handleReviewModerationUpdate = (data) => {
      console.log('Review moderation update:', data);
      fetchReviews();
    };

    const handleReviewBulkAction = (data) => {
      console.log('Review bulk action:', data);
      fetchReviews();
      setSelectedReviews([]);
      toast.success(`${data.count} reviews ${data.action}d successfully`, {
        duration: 4000,
      });
    };

    socket.on('review-pending', handleReviewPending);
    socket.on('review-moderation-update', handleReviewModerationUpdate);
    socket.on('review-bulk-action', handleReviewBulkAction);

    return () => {
      socket.off('review-pending', handleReviewPending);
      socket.off('review-moderation-update', handleReviewModerationUpdate);
      socket.off('review-bulk-action', handleReviewBulkAction);
    };
  }, [socket]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params.append(key, filters[key]);
        }
      });

      const response = await api.get(`/admin/reviews?${params.toString()}`);
      setReviews(response.data.reviews);
      setStatistics(response.data.statistics);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
      toast.error('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (reviewId, action, notes = '') => {
    try {
      await api.put(`/reviews/${reviewId}/${action}`, { moderationNotes: notes });
      fetchReviews();
      setShowReviewModal(false);
      setSelectedReview(null);
      setModerationNotes('');
      toast.success(`Review ${action}d successfully`, { duration: 4000 });
    } catch (error) {
      console.error(`Failed to ${action} review:`, error);
      toast.error(error.response?.data?.message || `Failed to ${action} review`);
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedReviews.length === 0) {
      toast.error('Please select reviews and an action');
      return;
    }

    if (!window.confirm(`Are you sure you want to ${bulkAction} ${selectedReviews.length} review(s)?`)) {
      return;
    }

    try {
      await api.post('/admin/reviews/bulk-action', {
        reviewIds: selectedReviews,
        action: bulkAction,
        moderationNotes: moderationNotes
      });
      setSelectedReviews([]);
      setBulkAction('');
      setModerationNotes('');
      toast.success(`Bulk action completed successfully`, { duration: 4000 });
    } catch (error) {
      console.error('Bulk action error:', error);
      toast.error(error.response?.data?.message || 'Failed to perform bulk action');
    }
  };

  const toggleReviewSelection = (reviewId) => {
    setSelectedReviews(prev =>
      prev.includes(reviewId)
        ? prev.filter(id => id !== reviewId)
        : [...prev, reviewId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedReviews.length === reviews.length) {
      setSelectedReviews([]);
    } else {
      setSelectedReviews(reviews.map(r => r._id));
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: '⏳ Pending' },
      approved: { bg: 'bg-green-100', text: 'text-green-800', label: '✅ Approved' },
      rejected: { bg: 'bg-red-100', text: 'text-red-800', label: '❌ Rejected' },
      hidden: { bg: 'bg-gray-100', text: 'text-gray-800', label: '👁️ Hidden' }
    };
    const badge = badges[status] || badges.pending;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  const openReviewModal = (review) => {
    setSelectedReview(review);
    setShowReviewModal(true);
    setModerationNotes(review.moderationNotes || '');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold">Review Moderation</h1>
            <button
              onClick={fetchReviews}
              className="btn-secondary flex items-center space-x-2"
            >
              <FiRefreshCw />
              <span>Refresh</span>
            </button>
          </div>

          {/* Statistics */}
          {statistics && (
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Total Reviews</p>
                <p className="text-2xl font-bold">{statistics.total}</p>
              </div>
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{statistics.byStatus.pending}</p>
              </div>
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Approved</p>
                <p className="text-2xl font-bold text-green-600">{statistics.byStatus.approved}</p>
              </div>
              <div className="card">
                <p className="text-sm text-gray-600 mb-1">Average Rating</p>
                <p className="text-2xl font-bold">{statistics.averageRating.toFixed(1)}</p>
              </div>
            </div>
          )}

          {/* Filters and Bulk Actions */}
          <div className="card mb-6">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary flex items-center space-x-2"
              >
                <FiFilter />
                <span>Filters</span>
              </button>
              
              {selectedReviews.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    {selectedReviews.length} selected
                  </span>
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Select Action</option>
                    <option value="approve">Approve</option>
                    <option value="reject">Reject</option>
                    <option value="hide">Hide</option>
                    <option value="restore">Restore</option>
                  </select>
                  <button
                    onClick={handleBulkAction}
                    className="btn-primary"
                    disabled={!bulkAction}
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            {showFilters && (
              <div className="grid grid-cols-4 gap-4 pt-4 border-t">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
                    className="input-field"
                  >
                    <option value="">All</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
                  <select
                    value={filters.rating}
                    onChange={(e) => setFilters({ ...filters, rating: e.target.value, page: 1 })}
                    className="input-field"
                  >
                    <option value="">All</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Verified Purchase</label>
                  <select
                    value={filters.verifiedPurchase}
                    onChange={(e) => setFilters({ ...filters, verifiedPurchase: e.target.value, page: 1 })}
                    className="input-field"
                  >
                    <option value="">All</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Flagged</label>
                  <select
                    value={filters.isFlagged}
                    onChange={(e) => setFilters({ ...filters, isFlagged: e.target.value, page: 1 })}
                    className="input-field"
                  >
                    <option value="">All</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
                    className="input-field"
                  />
                </div>
                <div className="col-span-2 flex items-end">
                  <button
                    onClick={() => setFilters({
                      status: '',
                      isFlagged: '',
                      verifiedPurchase: '',
                      rating: '',
                      tailorId: '',
                      customerId: '',
                      startDate: '',
                      endDate: '',
                      page: 1,
                      limit: 20
                    })}
                    className="btn-secondary"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Reviews Table */}
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
            </div>
          ) : reviews.length === 0 ? (
          <div className="card">
              <p className="text-center py-12 text-gray-500">No reviews found</p>
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedReviews.length === reviews.length && reviews.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tailor</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {reviews.map((review) => (
                    <tr key={review._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedReviews.includes(review._id)}
                          onChange={() => toggleReviewSelection(review._id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center space-x-1">
                          <FiPackage className="text-gray-400" />
                          <span>{review.orderId?.orderNumber || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">{review.customerId?.name || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm">{review.tailorId?.businessName || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FiStar
                              key={star}
                              className={star <= review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
                              size={14}
                            />
                          ))}
                          <span className="text-sm text-gray-600 ml-1">({review.rating})</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(review.status)}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => openReviewModal(review)}
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            View
                          </button>
                          {review.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(review._id, 'approve')}
                                className="text-green-600 hover:text-green-800 text-sm"
                                title="Approve"
                              >
                                <FiCheckCircle />
                              </button>
                              <button
                                onClick={() => openReviewModal(review)}
                                className="text-red-600 hover:text-red-800 text-sm"
                                title="Reject"
                              >
                                <FiXCircle />
                              </button>
                            </>
                          )}
                          {review.status === 'approved' && (
                            <button
                              onClick={() => handleStatusChange(review._id, 'hide')}
                              className="text-gray-600 hover:text-gray-800 text-sm"
                              title="Hide"
                            >
                              <FiEyeOff />
                            </button>
                          )}
                          {review.status === 'hidden' && (
                            <button
                              onClick={() => handleStatusChange(review._id, 'restore')}
                              className="text-green-600 hover:text-green-800 text-sm"
                              title="Restore"
                            >
                              <FiEye />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Review Details Modal */}
          {showReviewModal && selectedReview && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">Review Details</h2>
                    <button
                      onClick={() => {
                        setShowReviewModal(false);
                        setSelectedReview(null);
                        setModerationNotes('');
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <FiX size={24} />
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Order</p>
                    <p className="font-semibold">{selectedReview.orderId?.orderNumber || 'N/A'}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Customer</p>
                      <p className="font-semibold">{selectedReview.customerId?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Tailor</p>
                      <p className="font-semibold">{selectedReview.tailorId?.businessName || 'N/A'}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Rating</p>
                    <div className="flex items-center space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FiStar
                          key={star}
                          className={star <= selectedReview.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
                        />
                      ))}
                      <span className="ml-2">({selectedReview.rating}/5)</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Comment</p>
                    <p className="text-gray-700">{selectedReview.comment || 'No comment'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Status</p>
                    {getStatusBadge(selectedReview.status)}
                  </div>
                  {selectedReview.verifiedPurchase && (
                    <div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <FiCheckCircle className="mr-1" size={12} />
                        Verified Purchase
                      </span>
                    </div>
                  )}
                  {selectedReview.tailorResponse?.response && (
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm font-semibold text-blue-700 mb-2">Tailor Response</p>
                      <p className="text-sm text-gray-700">{selectedReview.tailorResponse.response}</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Moderation Notes
                    </label>
                    <textarea
                      className="input-field w-full"
                      rows="3"
                      value={moderationNotes}
                      onChange={(e) => setModerationNotes(e.target.value)}
                      placeholder="Add notes for moderation actions..."
                    />
                  </div>
                  <div className="flex space-x-2 pt-4 border-t">
                    {selectedReview.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleStatusChange(selectedReview._id, 'approve', moderationNotes)}
                          className="btn-primary flex items-center space-x-2"
                        >
                          <FiCheckCircle />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => handleStatusChange(selectedReview._id, 'reject', moderationNotes)}
                          className="btn-danger flex items-center space-x-2"
                        >
                          <FiXCircle />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                    {selectedReview.status === 'approved' && (
                      <button
                        onClick={() => handleStatusChange(selectedReview._id, 'hide', moderationNotes)}
                        className="btn-secondary flex items-center space-x-2"
                      >
                        <FiEyeOff />
                        <span>Hide</span>
                      </button>
                    )}
                    {selectedReview.status === 'hidden' && (
                      <button
                        onClick={() => handleStatusChange(selectedReview._id, 'restore', moderationNotes)}
                        className="btn-primary flex items-center space-x-2"
                      >
                        <FiEye />
                        <span>Restore</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowReviewModal(false);
                        setSelectedReview(null);
                        setModerationNotes('');
                      }}
                      className="btn-secondary"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
          </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminReviews;
