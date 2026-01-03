import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import AdvancedSearch from '../../components/customer/AdvancedSearch';
import TailorComparison from '../../components/customer/TailorComparison';
import { FiSearch, FiStar, FiMapPin, FiFilter, FiColumns } from 'react-icons/fi';
import toast from 'react-hot-toast';

const TailorDiscovery = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [tailors, setTailors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [comparisonTailors, setComparisonTailors] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    specialties: [],
    minRating: '',
    minPrice: '',
    maxPrice: '',
    maxDeliveryDays: '',
    location: '',
    radius: '',
    sortBy: 'rating',
    isAvailable: false
  });

  useEffect(() => {
    fetchTailors();
  }, [filters]);

  const fetchTailors = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.specialties && filters.specialties.length > 0) {
        params.specialties = JSON.stringify(filters.specialties);
      }
      if (filters.minRating) params.minRating = filters.minRating;
      if (filters.minPrice) params.minPrice = filters.minPrice;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.maxDeliveryDays) params.maxDeliveryDays = filters.maxDeliveryDays;
      if (filters.location) params.location = filters.location;
      if (filters.radius) params.radius = filters.radius;
      if (filters.isAvailable) params.isAvailable = filters.isAvailable;
      params.sortBy = filters.sortBy;

      const response = await api.get(`/customers/tailors`, { params });
      setTailors(response.data.tailors || []);
    } catch (error) {
      console.error('Failed to fetch tailors:', error);
      toast.error('Failed to load tailors');
    } finally {
      setLoading(false);
    }
  };

  const handleCompare = async (tailorId) => {
    try {
      // Check if already in comparison
      if (comparisonTailors.find(t => t._id === tailorId)) {
        toast.error('Tailor already in comparison');
        return;
      }

      // Limit to 3 tailors for comparison
      if (comparisonTailors.length >= 3) {
        toast.error('Maximum 3 tailors can be compared');
        return;
      }

      // Fetch tailor details with services
      const response = await api.get(`/customers/tailors/${tailorId}`);
      setComparisonTailors([...comparisonTailors, response.data.tailor]);
      toast.success('Added to comparison');
    } catch (error) {
      console.error('Failed to add to comparison:', error);
      toast.error('Failed to add tailor to comparison');
    }
  };

  const handleRemoveComparison = (tailorId) => {
    setComparisonTailors(comparisonTailors.filter(t => t._id !== tailorId));
    toast.success('Removed from comparison');
  };

  const handleClearComparison = () => {
    setComparisonTailors([]);
    toast.success('Comparison cleared');
  };

  useEffect(() => {
    if (!socket) return;
    const handleNewTailor = () => {
      fetchTailors();
    };
    socket.on('new-tailor-registered', handleNewTailor);
    return () => {
      socket.off('new-tailor-registered', handleNewTailor);
    };
  }, [socket]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Find Tailors</h1>

          {/* Comparison View */}
          {comparisonTailors.length > 0 && (
            <TailorComparison
              tailors={comparisonTailors}
              onRemove={handleRemoveComparison}
              onClear={handleClearComparison}
            />
          )}

          {/* Search and Filters */}
          <div className="card mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="relative flex-1 max-w-md">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search tailors..."
                  className="input-field pl-10"
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      fetchTailors();
                    }
                  }}
                />
              </div>
              <div className="flex gap-2">
                <AdvancedSearch
                  filters={filters}
                  setFilters={setFilters}
                  onApply={fetchTailors}
                  onReset={() => {
                    setFilters({
                      search: '',
                      specialties: [],
                      minRating: '',
                      minPrice: '',
                      maxPrice: '',
                      maxDeliveryDays: '',
                      location: '',
                      radius: '',
                      sortBy: 'rating',
                      isAvailable: false
                    });
                    fetchTailors();
                  }}
                  showAdvanced={showAdvanced}
                  setShowAdvanced={setShowAdvanced}
                />
              </div>
            </div>
            
            {/* Active Filters Display */}
            {(filters.specialties?.length > 0 || filters.minRating || filters.minPrice || filters.maxPrice || filters.maxDeliveryDays || filters.location || filters.isAvailable) && (
              <div className="flex flex-wrap gap-2 items-center text-sm">
                <span className="text-gray-600">Active filters:</span>
                {filters.specialties?.length > 0 && (
                  <span className="badge badge-info">
                    {filters.specialties.length} specialty{filters.specialties.length > 1 ? 'ies' : ''}
                  </span>
                )}
                {filters.minRating && (
                  <span className="badge badge-info">{filters.minRating}+ Stars</span>
                )}
                {(filters.minPrice || filters.maxPrice) && (
                  <span className="badge badge-info">
                    ${filters.minPrice || '0'} - ${filters.maxPrice || '∞'}
                  </span>
                )}
                {filters.maxDeliveryDays && (
                  <span className="badge badge-info">Max {filters.maxDeliveryDays} days</span>
                )}
                {filters.location && (
                  <span className="badge badge-info">Location: {filters.location}</span>
                )}
                {filters.isAvailable && (
                  <span className="badge badge-success">Available Only</span>
                )}
              </div>
            )}
          </div>

          {/* Tailors Grid */}
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tailors.map((tailor) => (
                <div
                  key={tailor._id}
                  className="card hover:shadow-lg transition-shadow"
                >
                  <div className="aspect-video bg-white border-2 border-black rounded-lg mb-4"></div>
                  <h3 className="text-xl font-semibold mb-2">{tailor.businessName}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{tailor.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <FiStar className="text-black" />
                      <span className="font-medium">{tailor.rating?.average?.toFixed(1) || '0.0'}</span>
                      <span className="text-gray-500 text-sm">
                        ({tailor.rating?.count || 0})
                      </span>
                    </div>
                    {tailor.isAvailable && (
                      <span className="badge badge-success">Available</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex gap-2">
                      <Link to={`/customer/tailors/${tailor._id}`} className="btn-secondary btn-sm">View Details</Link>
                      {tailor.isAvailable ? (
                        <Link to={`/customer/orders/new?tailorId=${tailor._id}`} className="btn-primary btn-sm">Place Order</Link>
                      ) : (
                        <span className="btn-secondary btn-sm opacity-50 cursor-not-allowed">Unavailable</span>
                      )}
                    </div>
                    <button
                      onClick={() => handleCompare(tailor._id)}
                      className="flex items-center gap-1 text-sm text-gray-600 hover:text-black"
                      title="Add to comparison"
                      disabled={comparisonTailors.find(t => t._id === tailor._id) || comparisonTailors.length >= 3}
                    >
                      <FiColumns size={16} />
                      {comparisonTailors.find(t => t._id === tailor._id) ? 'Added' : 'Compare'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default TailorDiscovery;


