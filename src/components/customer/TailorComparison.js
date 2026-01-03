import React from 'react';
import { Link } from 'react-router-dom';
import { FiStar, FiMapPin, FiDollarSign, FiClock, FiX, FiCheck } from 'react-icons/fi';

const TailorComparison = ({ tailors, onRemove, onClear }) => {
  if (!tailors || tailors.length === 0) {
    return null;
  }

  const getServicePriceRange = (services) => {
    if (!services || services.length === 0) return 'N/A';
    const prices = services.map(s => s.price || 0).filter(p => p > 0);
    if (prices.length === 0) return 'Contact';
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `$${min}` : `$${min} - $${max}`;
  };

  const getAverageDeliveryTime = (services) => {
    if (!services || services.length === 0) return 'N/A';
    const deliveryTimes = services.map(s => s.estimatedDelivery || 0).filter(d => d > 0);
    if (deliveryTimes.length === 0) return 'N/A';
    const avg = Math.round(deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length);
    return `${avg} days`;
  };

  return (
    <div className="card mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Compare Tailors ({tailors.length})</h2>
        <button
          onClick={onClear}
          className="text-sm text-gray-600 hover:text-gray-800"
        >
          Clear All
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead className="bg-white border-b-2 border-black">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Tailor</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Rating</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Price Range</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Delivery</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Location</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Availability</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black">
            {tailors.map((tailor) => (
              <tr key={tailor._id}>
                <td className="px-4 py-3">
                  <div>
                    <h3 className="font-medium text-black">{tailor.businessName}</h3>
                    <p className="text-xs text-gray-500 line-clamp-1">{tailor.description}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <FiStar className="text-black" size={14} />
                    <span className="font-medium">{tailor.rating?.average?.toFixed(1) || '0.0'}</span>
                    <span className="text-xs text-gray-500">({tailor.rating?.count || 0})</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <FiDollarSign size={14} className="text-gray-400" />
                    <span>{getServicePriceRange(tailor.services)}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <FiClock size={14} className="text-gray-400" />
                    <span>{getAverageDeliveryTime(tailor.services)}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <FiMapPin size={14} className="text-gray-400" />
                    <span className="text-sm">{tailor.location?.city || 'N/A'}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {tailor.isAvailable ? (
                    <span className="badge badge-success flex items-center gap-1 w-fit">
                      <FiCheck size={12} />
                      Available
                    </span>
                  ) : (
                    <span className="badge badge-danger w-fit">Unavailable</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/customer/tailors/${tailor._id}`}
                      className="text-black hover:text-black text-sm font-medium"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => onRemove(tailor._id)}
                      className="text-black hover:text-red-700"
                      title="Remove from comparison"
                    >
                      <FiX size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Link
          to="/customer/tailors"
          className="btn-secondary"
        >
          Find More Tailors
        </Link>
      </div>
    </div>
  );
};

export default TailorComparison;

