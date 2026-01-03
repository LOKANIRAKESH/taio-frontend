import React, { useState } from 'react';
import { FiFilter, FiX, FiMapPin, FiDollarSign, FiClock, FiStar } from 'react-icons/fi';

const AdvancedSearch = ({ filters, setFilters, onApply, onReset, showAdvanced, setShowAdvanced }) => {
  const [localFilters, setLocalFilters] = useState({
    search: filters.search || '',
    specialties: filters.specialties || [],
    minRating: filters.minRating || '',
    minPrice: filters.minPrice || '',
    maxPrice: filters.maxPrice || '',
    maxDeliveryDays: filters.maxDeliveryDays || '',
    location: filters.location || '',
    radius: filters.radius || '',
    sortBy: filters.sortBy || 'rating',
    isAvailable: filters.isAvailable || false
  });

  const specialtiesOptions = ['Menswear', 'Womenswear', 'Formal', 'Casual', 'Traditional', 'Alterations'];
  const sortOptions = [
    { value: 'rating', label: 'Highest Rated' },
    { value: 'price', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'distance', label: 'Distance' },
    { value: 'delivery', label: 'Fastest Delivery' },
    { value: 'orders', label: 'Most Orders' },
    { value: 'name', label: 'Name (A-Z)' }
  ];

  const handleSpecialtyToggle = (specialty) => {
    const updated = localFilters.specialties.includes(specialty)
      ? localFilters.specialties.filter(s => s !== specialty)
      : [...localFilters.specialties, specialty];
    setLocalFilters({ ...localFilters, specialties: updated });
  };

  const handleApply = () => {
    setFilters(localFilters);
    onApply?.(localFilters);
    setShowAdvanced(false);
  };

  const handleReset = () => {
    const resetFilters = {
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
    };
    setLocalFilters(resetFilters);
    setFilters(resetFilters);
    onReset?.();
  };

  if (!showAdvanced) {
    return (
      <button
        onClick={() => setShowAdvanced(true)}
        className="btn-secondary flex items-center gap-2"
      >
        <FiFilter />
        Advanced Filters
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b-2 border-black p-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-black">Advanced Search & Filters</h2>
          <button
            onClick={() => setShowAdvanced(false)}
            className="text-black hover:underline"
          >
            <FiX size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Search by name or description..."
              value={localFilters.search}
              onChange={(e) => setLocalFilters({ ...localFilters, search: e.target.value })}
            />
          </div>

          {/* Specialties - Multiple Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Specialties (Select Multiple)
            </label>
            <div className="flex flex-wrap gap-2">
              {specialtiesOptions.map((specialty) => (
                <button
                  key={specialty}
                  type="button"
                  onClick={() => handleSpecialtyToggle(specialty)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors border-2 ${
                    localFilters.specialties.includes(specialty)
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-black border-black hover:bg-gray-100'
                  }`}
                >
                  {specialty}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiStar />
              Minimum Rating
            </label>
            <select
              className="input-field"
              value={localFilters.minRating}
              onChange={(e) => setLocalFilters({ ...localFilters, minRating: e.target.value })}
            >
              <option value="">All Ratings</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4">4+ Stars</option>
              <option value="3.5">3.5+ Stars</option>
              <option value="3">3+ Stars</option>
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiDollarSign />
              Price Range
            </label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <input
                  type="number"
                  className="input-field"
                  placeholder="Min Price ($)"
                  value={localFilters.minPrice}
                  onChange={(e) => setLocalFilters({ ...localFilters, minPrice: e.target.value })}
                  min="0"
                />
              </div>
              <div>
                <input
                  type="number"
                  className="input-field"
                  placeholder="Max Price ($)"
                  value={localFilters.maxPrice}
                  onChange={(e) => setLocalFilters({ ...localFilters, maxPrice: e.target.value })}
                  min="0"
                />
              </div>
            </div>
          </div>

          {/* Delivery Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiClock />
              Maximum Delivery Time
            </label>
            <select
              className="input-field"
              value={localFilters.maxDeliveryDays}
              onChange={(e) => setLocalFilters({ ...localFilters, maxDeliveryDays: e.target.value })}
            >
              <option value="">Any Time</option>
              <option value="3">3 days</option>
              <option value="7">1 week</option>
              <option value="14">2 weeks</option>
              <option value="30">1 month</option>
            </select>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <FiMapPin />
              Location (City/ZIP)
            </label>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="text"
                className="input-field"
                placeholder="City or ZIP code"
                value={localFilters.location}
                onChange={(e) => setLocalFilters({ ...localFilters, location: e.target.value })}
              />
              <select
                className="input-field"
                value={localFilters.radius}
                onChange={(e) => setLocalFilters({ ...localFilters, radius: e.target.value })}
              >
                <option value="">Any Distance</option>
                <option value="5">Within 5 miles</option>
                <option value="10">Within 10 miles</option>
                <option value="25">Within 25 miles</option>
                <option value="50">Within 50 miles</option>
              </select>
            </div>
          </div>

          {/* Availability */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="availableOnly"
              className="w-4 h-4 text-black rounded focus:ring-gray-700"
              checked={localFilters.isAvailable}
              onChange={(e) => setLocalFilters({ ...localFilters, isAvailable: e.target.checked })}
            />
            <label htmlFor="availableOnly" className="ml-2 text-sm text-gray-700">
              Show only available tailors
            </label>
          </div>

          {/* Sort Options */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sort By
            </label>
            <select
              className="input-field"
              value={localFilters.sortBy}
              onChange={(e) => setLocalFilters({ ...localFilters, sortBy: e.target.value })}
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Actions */}
        <div className="sticky bottom-0 bg-white border-t-2 border-black p-4 flex justify-end gap-3">
          <button
            onClick={handleReset}
            className="btn-secondary"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
            className="btn-primary"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdvancedSearch;

