import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiStar, FiMapPin, FiClock, FiHeart } from 'react-icons/fi';
import toast from 'react-hot-toast';

const TailorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [tailor, setTailor] = useState(null);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTailorDetails();
  }, [id]);

  // Listen for new reviews via Socket.io
  useEffect(() => {
    if (!socket || !tailor) return;

    const handleNewReview = (data) => {
      // Check if review is for this tailor
      if (data.tailorId === id || data.tailorId === tailor._id) {
        console.log('New review received for this tailor:', data);
        
        // Refresh reviews to show new review
        fetchTailorDetails();
        
        toast.success(`⭐ New review received! Rating: ${data.rating}/5 stars`, {
          duration: 4000,
          icon: '⭐',
        });
      }
    };

    const handleRatingUpdated = (data) => {
      // Check if rating update is for this tailor
      if (data.tailorId === id || data.tailorId === tailor._id) {
        console.log('Rating updated for this tailor:', data);
        
        // Update tailor rating immediately
        if (tailor && data.rating) {
          setTailor(prevTailor => ({
            ...prevTailor,
            rating: {
              average: data.rating.average,
              count: data.rating.count
            }
          }));
        }
        
        // Refresh tailor details to get updated rating
        fetchTailorDetails();
      }
    };

    socket.on('new-review', handleNewReview);
    socket.on('rating-updated', handleRatingUpdated);

    return () => {
      socket.off('new-review', handleNewReview);
      socket.off('rating-updated', handleRatingUpdated);
    };
  }, [socket, tailor, id]);

  const fetchTailorDetails = async () => {
    try {
      const response = await api.get(`/customers/tailors/${id}`);
      setTailor(response.data.tailor);
      setServices(response.data.services);
      setReviews(response.data.reviews);
    } catch (error) {
      console.error('Failed to fetch tailor details:', error);
      toast.error('Failed to load tailor details');
    } finally {
      setLoading(false);
    }
  };

  const addToFavorites = async () => {
    try {
      await api.post('/customers/favorites', { tailorId: id });
      toast.success('Added to favorites');
    } catch (error) {
      toast.error('Failed to add to favorites');
    }
  };

  const messageTailor = async () => {
    try {
      const participantId = tailor?.userId?._id || tailor?.userId;
      if (!participantId) return toast.error('Tailor user not found');
      const res = await api.post('/chat/conversations', { participantId });
      const chatId = res.data?.chat?._id;
      if (chatId) {
        navigate(`/chat?chatId=${chatId}`);
      } else {
        navigate('/chat');
      }
    } catch (e) {
      toast.error('Could not start chat');
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          {tailor && (
            <>
              <div className="card mb-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold mb-2">{tailor.businessName}</h1>
                    <p className="text-gray-600">{tailor.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={addToFavorites} className="btn-secondary">
                      <FiHeart className="inline mr-2" />
                      Add to Favorites
                    </button>
                    <button onClick={messageTailor} className="btn-secondary">
                      Message
                    </button>
                    {services.length > 0 && tailor.isAvailable && (
                      <button
                        onClick={() => {
                          if (services.length === 1) {
                            // If only one service, go directly to place order
                            navigate(`/customer/orders/new?tailorId=${id}&serviceId=${services[0]._id}`);
                          } else {
                            // If multiple services, scroll to services section or show selection
                            document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth' });
                            toast.info('Please select a service below to place an order');
                          }
                        }}
                        className="btn-primary"
                      >
                        Place Order
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-1">
                    <FiStar className="text-black" />
                    <span className="font-semibold">{tailor.rating?.average?.toFixed(1) || '0.0'}</span>
                    <span className="text-gray-500">({tailor.rating?.count || 0} reviews)</span>
                  </div>
                  {tailor.location?.city && (
                    <div className="flex items-center space-x-1 text-gray-600">
                      <FiMapPin />
                      <span>{tailor.location.city}, {tailor.location.state}</span>
                    </div>
                  )}
                  {tailor.isAvailable ? (
                    <span className="badge badge-success">Available</span>
                  ) : (
                    <span className="badge badge-danger">Unavailable</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card" id="services-section">
                  <h2 className="text-xl font-semibold mb-4">Services</h2>
                  {services.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-500 mb-4">No services available from this tailor yet.</p>
                      <button onClick={messageTailor} className="btn-secondary">
                        Contact Tailor
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {services.map((service) => (
                      <div key={service._id} className="border-b pb-4 last:border-0">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-semibold">{service.name}</h3>
                            <p className="text-sm text-gray-600">{service.description}</p>
                            <p className="text-sm text-gray-500 mt-1">
                              <FiClock className="inline mr-1" />
                              {service.estimatedTime?.value} {service.estimatedTime?.unit}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-black">${service.price}</p>
                            <Link
                              to={`/customer/orders/new?tailorId=${id}&serviceId=${service._id}`}
                              className="btn-primary text-sm mt-2"
                            >
                              Order Now
                            </Link>
                          </div>
                        </div>
                      </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <h2 className="text-xl font-semibold mb-4">Reviews</h2>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {reviews.length === 0 ? (
                      <p className="text-gray-500">No reviews yet</p>
                    ) : (
                      reviews.map((review) => (
                        <div key={review._id} className="border-b pb-4 last:border-0">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold">{review.customerId?.name}</span>
                            <div className="flex items-center space-x-1">
                              <FiStar className="text-black" />
                              <span>{review.rating}</span>
                            </div>
                          </div>
                          <p className="text-gray-600 text-sm">{review.comment}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default TailorDetails;


