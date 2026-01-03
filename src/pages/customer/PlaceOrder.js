 import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { FiPackage, FiCalendar, FiMapPin, FiInfo, FiClock, FiTag, FiCheck, FiX, FiStar, FiRefreshCw } from 'react-icons/fi';
import toast from 'react-hot-toast';

const PlaceOrder = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState(null);
  const [formData, setFormData] = useState({
    tailorId: searchParams.get('tailorId') || '',
    serviceId: searchParams.get('serviceId') || '',
    measurements: {},
    fabric: { name: '', color: '', supplier: '' },
    specialInstructions: '',
    deliveryDate: '',
    deliveryAddress: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    },
    discountCode: ''
  });
  const [discount, setDiscount] = useState(null);
  const [validatingDiscount, setValidatingDiscount] = useState(false);
  const [service, setService] = useState(null);
  const [tailor, setTailor] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [measurements, setMeasurements] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [useManualMeasurements, setUseManualMeasurements] = useState(false);
  const [manualMeasurements, setManualMeasurements] = useState({
    chest: '',
    waist: '',
    hips: '',
    height: ''
  });
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [orderSummary, setOrderSummary] = useState(null);
  const [savedAddress, setSavedAddress] = useState(null);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);
  const [currentStep, setCurrentStep] = useState(1); // 1: Choose Tailor, 2: Acknowledge Tailor, 3: Measurements, 4: Order Details, 5: Confirmation
  const [measurementsCompleted, setMeasurementsCompleted] = useState(false);
  const [availableTailors, setAvailableTailors] = useState([]);
  const [loadingTailors, setLoadingTailors] = useState(false);

  useEffect(() => {
    fetchMeasurements();
    fetchUserAddress();
    
    // Initialize with URL params if available
    const tailorIdFromParams = searchParams.get('tailorId');
    const serviceIdFromParams = searchParams.get('serviceId');
    
    if (tailorIdFromParams) {
      setFormData(prev => ({ ...prev, tailorId: tailorIdFromParams }));
      // Fetch tailor details
      fetchTailorDetails(tailorIdFromParams);
      
      // If both tailor and service are provided, go directly to step 3 (measurements)
      if (tailorIdFromParams && serviceIdFromParams) {
        setFormData(prev => ({ ...prev, tailorId: tailorIdFromParams, serviceId: serviceIdFromParams }));
        // Fetch service details
        fetchServiceDetails(tailorIdFromParams, serviceIdFromParams);
        // Set current step to measurements (step 3)
        setCurrentStep(3);
      } else {
        // If only tailor is provided, go to step 2 (acknowledge)
        setCurrentStep(2);
      }
    } else {
      // No tailor selected, start at step 1
      setCurrentStep(1);
    }
    
    // Fetch tailors list when on step 1
    if (currentStep === 1) {
      fetchTailors();
    }
  }, []);

  // Listen for real-time order status updates via Socket.io
  useEffect(() => {
    if (!socket || !placedOrderId) return;

    const handleOrderPlaced = (data) => {
      if (data.orderId === placedOrderId || data.orderNumber) {
        console.log('Order placed confirmation received:', data);
        // Only show if not already navigated
        if (!orderPlaced) {
          toast.success(`Order #${data.orderNumber || data.orderId} has been placed successfully! The tailor has been notified.`, {
            duration: 5000,
          });
        }
      }
    };

    const handleOrderStatusChange = (data) => {
      if (data.orderId === placedOrderId || data.orderNumber) {
        console.log('Order status updated:', data);
        toast.info(`Your order status has been updated to: ${data.status}`, {
          duration: 4000,
        });
        
        // Navigate to order tracking if status changed after placement
        if (data.status !== 'pending' && placedOrderId) {
          setTimeout(() => {
            navigate(`/customer/orders/${placedOrderId}`);
          }, 2000);
        }
      }
    };

    socket.on('order-placed', handleOrderPlaced);
    socket.on('order-status-changed', handleOrderStatusChange);

    return () => {
      socket.off('order-placed', handleOrderPlaced);
      socket.off('order-status-changed', handleOrderStatusChange);
    };
  }, [socket, placedOrderId, navigate, orderPlaced]);

  const fetchTailors = async () => {
    setLoadingTailors(true);
    try {
      const response = await api.get('/customers/tailors', {
        params: {
          isAvailable: true, // Only show available tailors
          limit: 100,
          // Add timestamp to prevent caching and get fresh data
          _t: Date.now()
        }
      });
      setAvailableTailors(response.data.tailors || []);
      
      // If tailorId is in URL params, pre-select it
      if (formData.tailorId && !tailor) {
        const preSelectedTailor = (response.data.tailors || []).find(t => t._id === formData.tailorId);
        if (preSelectedTailor) {
          setTailor(preSelectedTailor);
          // Also fetch fresh services for this tailor
          try {
            const tailorResponse = await api.get(`/customers/tailors/${formData.tailorId}`, {
              params: { _t: Date.now() }
            });
            if (tailorResponse.data.services) {
              setServices(tailorResponse.data.services || []);
            }
          } catch (err) {
            console.error('Failed to fetch initial services:', err);
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch tailors:', error);
      toast.error('Failed to load tailors. Please try again.');
    } finally {
      setLoadingTailors(false);
    }
  };

  const fetchUserAddress = async () => {
    try {
      // Get user info from auth context (it might have address)
      if (user?.address && (user.address.street || user.address.city)) {
        setSavedAddress(user.address);
        // Pre-fill delivery address if empty
        if (!formData.deliveryAddress.street && !formData.deliveryAddress.city) {
          setFormData({
            ...formData,
            deliveryAddress: {
              street: user.address.street || '',
              city: user.address.city || '',
              state: user.address.state || '',
              zipCode: user.address.zipCode || '',
              country: user.address.country || ''
            }
          });
        }
      }
    } catch (e) {
      console.error('Failed to load user address', e);
    }
  };

  const fetchTailorDetails = async (tailorId) => {
    try {
      const response = await api.get(`/customers/tailors/${tailorId}`);
      setTailor(response.data.tailor);
      setServices(response.data.services || []);
      
      // If serviceId is in URL params, set the service
      const serviceIdFromParams = searchParams.get('serviceId');
      if (serviceIdFromParams) {
        const foundService = (response.data.services || []).find(s => s._id === serviceIdFromParams);
        if (foundService) {
          setService(foundService);
          setFormData(prev => ({ ...prev, serviceId: serviceIdFromParams }));
        }
      }
    } catch (error) {
      console.error('Failed to fetch tailor details:', error);
      toast.error('Failed to load tailor details');
    }
  };

  const fetchServiceDetails = async (tailorId, serviceId) => {
    try {
      if (!tailorId) return;
      
      // Always fetch fresh data from the server
      const response = await api.get(`/customers/tailors/${tailorId}`, {
        params: {
          // Add timestamp to prevent caching
          _t: Date.now()
        }
      });
      
      // Update tailor with latest data
      if (response.data.tailor) {
        setTailor(response.data.tailor);
      }
      
      const fetchedServices = response.data.services || [];
      setServices(fetchedServices);
      
      // Update selected service with fresh data
      if (serviceId) {
        const foundService = fetchedServices.find(s => s._id === serviceId);
        if (foundService) {
          setService(foundService);
          setFormData(prev => ({ ...prev, serviceId: serviceId }));
        } else {
          // Service might have been deleted, clear it
          setService(null);
          setFormData(prev => ({ ...prev, serviceId: '' }));
          toast.error('Selected service no longer available. Please select another.');
        }
      } else if (formData.serviceId) {
        const foundService = fetchedServices.find(s => s._id === formData.serviceId);
        if (foundService) {
          setService(foundService);
        } else {
          // Service might have been deleted, clear it
          setService(null);
          setFormData(prev => ({ ...prev, serviceId: '' }));
          toast.error('Selected service no longer available. Please select another.');
        }
      }
    } catch (error) {
      console.error('Failed to fetch service:', error);
      toast.error('Failed to load service details');
    }
  };

  const fetchMeasurements = async () => {
    try {
      const res = await api.get('/customers/measurements');
      setMeasurements(res.data.measurements || []);
      const def = (res.data.measurements || []).find(m => m.isDefault);
      if (def) {
        setSelectedProfileId(def._id);
      }
    } catch (e) {
      console.error('Failed to load measurements', e);
    }
  };

  const validateDiscountCode = async () => {
    if (!formData.discountCode?.trim()) {
      toast.error('Please enter a discount code');
      return;
    }

    if (!service || !formData.tailorId || !formData.serviceId) {
      toast.error('Please select a service first');
      return;
    }

    setValidatingDiscount(true);
    try {
      const response = await api.post('/customers/discount/validate', {
        code: formData.discountCode.trim(),
        orderAmount: service.price,
        tailorId: formData.tailorId,
        serviceId: formData.serviceId
      });

      setDiscount(response.data.discount);
      // Ensure formData.discountCode matches the validated code
      setFormData(prev => ({ ...prev, discountCode: response.data.discount.code }));
      toast.success(`Discount code "${response.data.discount.code}" applied! Save: $${response.data.discount.discountAmount.toFixed(2)}`);
    } catch (error) {
      setDiscount(null);
      const errorMessage = error.response?.data?.message || 'Invalid discount code';
      toast.error(errorMessage);
    } finally {
      setValidatingDiscount(false);
    }
  };

  const removeDiscount = () => {
    setDiscount(null);
    setFormData(prev => ({ ...prev, discountCode: '' }));
  };

  // Calculate final price
  const getFinalPrice = () => {
    if (!service) return 0;
    const basePrice = service.price;
    const discountAmount = discount?.discountAmount || 0;
    return Math.max(0, basePrice - discountAmount);
  };

  const validateForm = () => {
    // Validate delivery date
    if (!formData.deliveryDate) {
      toast.error('Please select a delivery date');
      return false;
    }

    const selectedDate = new Date(formData.deliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 1); // Max 1 year in future

    if (selectedDate <= today) {
      toast.error('Delivery date must be at least 1 day from today');
      return false;
    }

    if (selectedDate > maxDate) {
      toast.error('Delivery date cannot be more than 1 year in the future');
      return false;
    }

    return true;
  };

  const handleTailorServiceNext = () => {
    // Validate tailor and service are selected
    if (!formData.tailorId || !formData.serviceId) {
      toast.error('Please select a tailor and service');
      return;
    }

    if (!service || !tailor) {
      toast.error('Loading service details. Please wait...');
      return;
    }

    // Move to measurements step (Step 3)
    setCurrentStep(3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // If measurements not completed, go to step 1
    if (!measurementsCompleted) {
      setCurrentStep(1);
      toast.error('Please complete measurements first');
      return;
    }

    // If tailor not selected, go to step 1
    if (!formData.tailorId) {
      setCurrentStep(1);
      toast.error('Please select a tailor first');
      return;
    }

    // If service not selected, go to step 2
    if (!formData.serviceId) {
      setCurrentStep(2);
      toast.error('Please select a service first');
      return;
    }

    // Validate service and tailor are loaded
    if (!service || !tailor) {
      toast.error('Service or tailor information is missing. Please refresh the page.');
      return;
    }

    // Validate delivery date and other fields
    const validation = validateForm();
    if (!validation) {
      return;
    }

    // Build order summary for confirmation
    const summary = {
      service: service,
      tailor: tailor,
      measurements: formData.measurements,
      measurementProfile: useManualMeasurements ? null : measurements.find(m => m._id === selectedProfileId),
      fabric: formData.fabric,
      deliveryDate: formData.deliveryDate,
      deliveryAddress: formData.deliveryAddress,
      specialInstructions: formData.specialInstructions,
      discount: discount,
      basePrice: service.price,
      finalPrice: getFinalPrice(),
      discountAmount: discount?.discountAmount || 0
    };

    setOrderSummary(summary);
    setCurrentStep(5); // Show confirmation
  };

  const handleConfirmOrder = async () => {
    setLoading(true);
    try {
      // Validate required fields
      if (!formData.tailorId || !formData.serviceId) {
        toast.error('Service and tailor are required');
        setLoading(false);
        return;
      }

      if (!formData.deliveryDate) {
        toast.error('Delivery date is required');
        setLoading(false);
        return;
      }

      // Validate measurements are provided
      const hasMeasurements = useManualMeasurements 
        ? (manualMeasurements.chest || manualMeasurements.waist || manualMeasurements.hips)
        : selectedProfileId && measurements.find(m => m._id === selectedProfileId);
      
      if (!hasMeasurements) {
        toast.error('Measurements are required');
        setLoading(false);
        return;
      }

      let payload = {
        tailorId: formData.tailorId,
        serviceId: formData.serviceId,
        deliveryDate: formData.deliveryDate,
        fabric: formData.fabric,
        specialInstructions: formData.specialInstructions,
        deliveryAddress: formData.deliveryAddress
      };
      
      // Handle measurements
      if (useManualMeasurements) {
        payload.measurements = manualMeasurements;
      } else if (selectedProfileId) {
        const prof = measurements.find(m => m._id === selectedProfileId);
        if (prof && prof.measurements) {
          payload.measurements = prof.measurements;
        } else {
          toast.error('Please select valid measurements');
          setLoading(false);
          return;
        }
      } else {
        toast.error('Measurements are required');
        setLoading(false);
        return;
      }

      // Only include discountCode if a valid discount was applied
      if (discount && discount.code) {
        payload.discountCode = discount.code;
      }

      console.log('Placing order with payload:', payload);
      
      // Show loading state with real-time feedback
      toast.loading('Placing your order...', { id: 'placing-order' });
      
      const response = await api.post('/customers/orders', payload);
      console.log('Order placed successfully:', response.data);

      const orderId = response.data.order?._id;
      if (orderId) {
        setPlacedOrderId(orderId);
        setOrderPlaced(true);
      }

      // Dismiss loading toast and show success
      toast.dismiss('placing-order');
      
      toast.success(`Order #${response.data.order?.orderNumber || 'placed'} placed successfully! The tailor has been notified.`, {
        duration: 4000,
        icon: '🎉',
      });

      // Save address to profile if requested
      if (saveAddressToProfile && formData.deliveryAddress.street) {
        try {
          // Update user address via auth profile update endpoint
          await api.put('/auth/profile', {
            address: formData.deliveryAddress
          });
          toast.success('Address saved to profile');
        } catch (addressError) {
          console.error('Failed to save address:', addressError);
          // Don't fail the order if address save fails
        }
      }

      // Navigate to order tracking page after a brief delay to show success message
      const finalOrderId = orderId || response.data.order?._id;
      if (finalOrderId) {
        setTimeout(() => {
          navigate(`/customer/orders/${finalOrderId}`);
        }, 2000);
      } else {
        // Fallback: Navigate to orders list if order ID is missing
        setTimeout(() => {
      navigate('/customer/orders');
        }, 2000);
      }
    } catch (error) {
      console.error('Order placement error:', error);
      console.error('Error response:', error.response);
      
      // Dismiss loading toast if it exists
      toast.dismiss('placing-order');
      
      const errorMessage = error.response?.data?.message 
        || error.response?.data?.error
        || error.message 
        || 'Failed to place order. Please check all required fields and try again.';
      toast.error(errorMessage, {
        duration: 5000,
      });
      setLoading(false);
      setShowConfirmation(false);
      // Reset order placed state
      setOrderPlaced(false);
      setPlacedOrderId(null);
    }
  };

  const useSavedAddress = () => {
    if (savedAddress) {
      setFormData({
        ...formData,
        deliveryAddress: {
          street: savedAddress.street || '',
          city: savedAddress.city || '',
          state: savedAddress.state || '',
          zipCode: savedAddress.zipCode || '',
          country: savedAddress.country || ''
        }
      });
    }
  };

  const handleMeasurementsNext = () => {
    // Validate measurements
    let finalMeasurements = null;
    if (useManualMeasurements) {
      // Get the service category and item type
      const serviceCategory = service?.category || 'Menswear';
      const serviceItemType = service?.name?.toLowerCase().includes('shirt') ? 'Shirt' : 
                             service?.name?.toLowerCase().includes('pant') ? 'Pants' : 
                             service?.name?.toLowerCase().includes('suit') ? 'Suit' : 'Shirt';
      
      // Get required measurements for this service
      const measurementTemplates = {
        // Menswear templates
        Menswear: {
          Shirt: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'shirtLength', 'neck'],
          Pants: ['waist', 'hips', 'inseam', 'outseam', 'thigh', 'ankle'],
          Suit: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'shirtLength', 'neck', 'inseam', 'outseam', 'thigh', 'ankle'],
          Jacket: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'neck'],
          Coat: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'neck', 'height']
        },
        // Womenswear templates
        Womenswear: {
          Dress: ['chest', 'waist', 'hips', 'shoulders', 'height'],
          Blouse: ['chest', 'waist', 'shoulders', 'sleeveLength', 'shirtLength', 'neck'],
          Skirt: ['waist', 'hips', 'height'],
          Pants: ['waist', 'hips', 'inseam', 'outseam', 'thigh', 'ankle'],
          Suit: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'shirtLength', 'neck', 'inseam', 'outseam', 'thigh', 'ankle']
        },
        // Kids templates
        Kids: {
          Shirt: ['chest', 'waist', 'height'],
          Pants: ['waist', 'inseam', 'outseam', 'height'],
          Dress: ['chest', 'waist', 'hips', 'height']
        },
        // General templates for other categories
        Formal: {
          Shirt: ['chest', 'waist', 'hips', 'shoulders', 'sleeveLength', 'shirtLength', 'neck'],
          Pants: ['waist', 'hips', 'inseam', 'outseam', 'thigh', 'ankle']
        },
        Casual: {
          Shirt: ['chest', 'waist', 'shoulders', 'sleeveLength', 'shirtLength'],
          Pants: ['waist', 'hips', 'inseam', 'outseam']
        }
      };
      
      const template = measurementTemplates[serviceCategory]?.[serviceItemType] || 
                      measurementTemplates[serviceCategory]?.Shirt || 
                      ['chest', 'waist', 'hips'];
      
      // Check that at least one required measurement is provided
      const hasRequiredMeasurement = template.some(field => 
        manualMeasurements[field] && parseFloat(manualMeasurements[field]) > 0
      );
      
      if (!hasRequiredMeasurement) {
        toast.error(`At least one of the required measurements for ${serviceCategory} ${serviceItemType} is required: ${template.join(', ')}`);
        return;
      }

      // Validate measurement ranges
      const measurementRanges = {
        chest: { min: 20, max: 60, label: 'Chest' },
        waist: { min: 20, max: 60, label: 'Waist' },
        hips: { min: 20, max: 70, label: 'Hips' },
        shoulders: { min: 10, max: 30, label: 'Shoulders' },
        sleeveLength: { min: 15, max: 40, label: 'Sleeve Length' },
        shirtLength: { min: 20, max: 45, label: 'Shirt Length' },
        inseam: { min: 20, max: 40, label: 'Inseam' },
        outseam: { min: 25, max: 50, label: 'Outseam' },
        thigh: { min: 15, max: 40, label: 'Thigh' },
        neck: { min: 10, max: 25, label: 'Neck' },
        wrist: { min: 5, max: 12, label: 'Wrist' },
        ankle: { min: 7, max: 16, label: 'Ankle' },
        height: { min: 30, max: 90, label: 'Height' }
      };

      for (const [key, value] of Object.entries(manualMeasurements)) {
        if (value) {
          const numValue = parseFloat(value);
          const range = measurementRanges[key];
          
          if (range && (numValue < range.min || numValue > range.max)) {
            toast.error(`${range.label} should be between ${range.min} and ${range.max} inches`);
            return;
          }
        }
      }

      // Check for invalid characters
      for (const [key, value] of Object.entries(manualMeasurements)) {
        if (value && !/^\d*\.?\d*$/.test(value)) {
          toast.error(`Please enter valid numbers for all measurements`);
          return;
        }
      }

      finalMeasurements = manualMeasurements;
    } else if (selectedProfileId) {
      const prof = measurements.find(m => m._id === selectedProfileId);
      if (prof && prof.measurements) {
        // Validate that the profile is appropriate for this service
        const serviceCategory = service?.category || 'Menswear';
        const serviceItemType = service?.name?.toLowerCase().includes('shirt') ? 'Shirt' : 
                               service?.name?.toLowerCase().includes('pant') ? 'Pants' : 
                               service?.name?.toLowerCase().includes('suit') ? 'Suit' : 'Shirt';
        
        // Check if profile matches service category and item type
        if (prof.category !== serviceCategory || prof.itemType !== serviceItemType) {
          toast.error(`The selected measurement profile (${prof.category} ${prof.itemType}) doesn't match the service type (${serviceCategory} ${serviceItemType}). Please select a matching profile or enter measurements manually.`);
          return;
        }
        
        finalMeasurements = prof.measurements;
      } else {
        toast.error('Please select valid measurements');
        return;
      }
    } else {
      toast.error('Please select a measurement profile or enter measurements manually');
      return;
    }

    // Update form data with measurements
    setFormData({
      ...formData,
      measurements: finalMeasurements
    });
    
    setMeasurementsCompleted(true);
    setCurrentStep(4);
  };

  const handleSelectTailor = async (selectedTailor) => {
    setFormData(prev => ({ ...prev, tailorId: selectedTailor._id, serviceId: '' })); // Clear serviceId when changing tailor
    setTailor(selectedTailor);
    setService(null); // Clear current service
    setServices([]); // Clear services list
    
    // Fetch fresh services for the selected tailor (always get latest data)
    try {
      const response = await api.get(`/customers/tailors/${selectedTailor._id}`, {
        params: { _t: Date.now() } // Prevent caching to get latest updates
      });
      setTailor(response.data.tailor); // Update with fresh tailor data
      setServices(response.data.services || []); // Set fresh services list
    } catch (error) {
      console.error('Failed to fetch tailor services:', error);
      toast.error('Failed to load tailor services');
    }
    
    setCurrentStep(2); // Move to acknowledge step
  };

  const handleAcknowledgeTailor = () => {
    if (!formData.tailorId || !tailor) {
      toast.error('Please select a tailor first');
      return;
    }
    if (!formData.serviceId || !service) {
      toast.error('Please select a service first');
      return;
    }
    // Move to measurements step
    setCurrentStep(3);
  };

  if (!service && formData.serviceId) {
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

  // Step indicator component
  const StepIndicator = () => (
    <div className="mb-6">
      <div className="flex items-center justify-between max-w-4xl mx-auto text-xs">
        <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            {currentStep > 1 ? '✓' : '1'}
          </div>
          <span className="ml-2 font-medium">Choose Tailor</span>
        </div>
        <div className={`flex-1 h-1 mx-2 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
        <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            {currentStep > 2 ? '✓' : '2'}
          </div>
          <span className="ml-2 font-medium">Acknowledge</span>
        </div>
        <div className={`flex-1 h-1 mx-2 ${currentStep >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
        <div className={`flex items-center ${currentStep >= 3 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            {currentStep > 3 ? '✓' : '3'}
          </div>
          <span className="ml-2 font-medium">Measurements</span>
        </div>
        <div className={`flex-1 h-1 mx-2 ${currentStep >= 4 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
        <div className={`flex items-center ${currentStep >= 4 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep >= 4 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            {currentStep > 4 ? '✓' : '4'}
          </div>
          <span className="ml-2 font-medium">Order Details</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <h1 className="text-3xl font-bold mb-2">Place New Order</h1>
            </div>

            <StepIndicator />

            {/* Step 1: Choose Tailor */}
            {currentStep === 1 && (
              <div className="card space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold mb-2">Step 1: Choose a Tailor</h2>
                  <p className="text-gray-600">Select a tailor to place your order with.</p>
                </div>

                {loadingTailors ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
                    <p className="text-gray-500 mt-4">Loading tailors...</p>
                  </div>
                ) : availableTailors.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 mb-4">No available tailors found at the moment.</p>
                    <Link to="/customer/tailors" className="btn-primary">
                      Browse All Tailors
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {availableTailors.map((tailorItem) => (
                      <div
                        key={tailorItem._id}
                        className={`border rounded-lg p-4 hover:shadow-md transition-all cursor-pointer ${
                          formData.tailorId === tailorItem._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                        }`}
                        onClick={() => handleSelectTailor(tailorItem)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-bold text-lg mb-1">{tailorItem.businessName}</h3>
                            {tailorItem.description && (
                              <p className="text-sm text-gray-600 mb-2 line-clamp-2">{tailorItem.description}</p>
                            )}
                            <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
                              {tailorItem.rating && (tailorItem.rating.average || tailorItem.rating.average === 0) && (
                  <span className="flex items-center">
                                  <FiStar className="mr-1 text-yellow-500 fill-current" />
                                  {typeof tailorItem.rating === 'number' 
                                    ? tailorItem.rating.toFixed(1)
                                    : (tailorItem.rating.average || 0).toFixed(1)
                                  }
                  </span>
                              )}
                              {tailorItem.location && (
                                <span className="flex items-center">
                                  <FiMapPin className="mr-1" />
                                  {typeof tailorItem.location === 'string' 
                                    ? tailorItem.location
                                    : (tailorItem.location.address || tailorItem.location.city || 'N/A')
                                  }
                  </span>
                              )}
                            </div>
                            {tailorItem.specialties && tailorItem.specialties.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {tailorItem.specialties.slice(0, 3).map((specialty, idx) => (
                                  <span key={idx} className="text-xs bg-gray-100 px-2 py-1 rounded">
                                    {specialty}
                    </span>
                                ))}
                              </div>
                  )}
                </div>
                          <div className="ml-4">
                            {formData.tailorId === tailorItem._id ? (
                              <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
                                <FiCheck className="text-white text-sm" />
                              </div>
                            ) : (
                              <div className="w-6 h-6 rounded-full border-2 border-gray-300"></div>
              )}
            </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {formData.tailorId && (
                  <div className="flex justify-end pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="btn-primary"
                    >
                      Next: Acknowledge Tailor →
                    </button>
              </div>
                )}
              </div>
            )}

            {/* Step 2: Acknowledge Tailor */}
            {currentStep === 2 && tailor && (
              <div className="card space-y-6">
                <div className="border-b pb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Step 2: Acknowledge Tailor Selection</h2>
                      <p className="text-gray-600">Please review your selected tailor and confirm to continue.</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        // Refresh services for this tailor with fresh data
                        try {
                          const response = await api.get(`/customers/tailors/${tailor._id}`, {
                            params: { _t: Date.now() } // Prevent caching
                          });
                          setTailor(response.data.tailor);
                          setServices(response.data.services || []);
                          // Clear service selection if the selected service no longer exists
                          if (formData.serviceId) {
                            const serviceExists = (response.data.services || []).some(s => s._id === formData.serviceId);
                            if (!serviceExists) {
                              setFormData(prev => ({ ...prev, serviceId: '' }));
                              setService(null);
                            } else {
                              // Update service with fresh data
                              const updatedService = response.data.services.find(s => s._id === formData.serviceId);
                              if (updatedService) {
                                setService(updatedService);
                              }
                            }
                          }
                          toast.success('Services refreshed with latest updates');
                        } catch (error) {
                          console.error('Failed to refresh services:', error);
                          toast.error('Failed to refresh services');
                        }
                      }}
                      className="btn-secondary text-sm flex items-center gap-1"
                      title="Refresh services to get latest updates"
                    >
                      <FiRefreshCw />
                      Refresh Services
                    </button>
                  </div>
                </div>

                <div className="border rounded-lg p-6 bg-gray-50">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold mb-2">{tailor.businessName}</h3>
                      {tailor.description && (
                        <p className="text-gray-600 mb-4">{tailor.description}</p>
                      )}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        {tailor.rating && (tailor.rating.average || tailor.rating.average === 0) && (
                      <div>
                            <span className="text-gray-600">Rating:</span>
                            <span className="ml-2 font-medium flex items-center">
                              <FiStar className="mr-1 text-yellow-500 fill-current" />
                              {typeof tailor.rating === 'number' 
                                ? tailor.rating.toFixed(1)
                                : (tailor.rating.average || 0).toFixed(1)
                              } / 5.0
                            </span>
                      </div>
                        )}
                        {tailor.location && (
                      <div>
                            <span className="text-gray-600">Location:</span>
                            <span className="ml-2 font-medium flex items-center">
                              <FiMapPin className="mr-1" />
                              {typeof tailor.location === 'string' 
                                ? tailor.location
                                : (tailor.location.address || tailor.location.city || tailor.location.state || 'N/A')
                              }
                        </span>
                      </div>
                        )}
                        {tailor.experience && (
                          <div>
                            <span className="text-gray-600">Experience:</span>
                            <span className="ml-2 font-medium">{tailor.experience} years</span>
                        </div>
                      )}
                      </div>
                      {tailor.specialties && tailor.specialties.length > 0 && (
                        <div className="mt-4">
                          <span className="text-gray-600 text-sm">Specialties:</span>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {tailor.specialties.map((specialty, idx) => (
                              <span key={idx} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                                {specialty}
                              </span>
                            ))}
                    </div>
                  </div>
                )}
                    </div>
                  </div>

                  {services.length > 0 && (
                    <div className="mt-6 pt-6 border-t">
                      <h4 className="font-semibold mb-3">Available Services:</h4>
                      <div className="space-y-2">
                        {services.map((serviceItem) => (
                          <div 
                            key={serviceItem._id} 
                            className={`flex justify-between items-center p-3 rounded border cursor-pointer transition-all ${
                              formData.serviceId === serviceItem._id 
                                ? 'bg-blue-50 border-blue-500' 
                                : 'bg-white border-gray-200 hover:bg-gray-50'
                            }`}
                            onClick={() => {
                              setFormData(prev => ({ ...prev, serviceId: serviceItem._id }));
                              setService(serviceItem); // Set the service directly instead of fetching again
                            }}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{serviceItem.name}</span>
                                {formData.serviceId === serviceItem._id && (
                                  <FiCheck className="text-blue-600" />
                                )}
                              </div>
                              {serviceItem.description && (
                                <p className="text-xs text-gray-600 mt-1">{serviceItem.description}</p>
                              )}
                              {serviceItem.estimatedTime && (
                                <p className="text-xs text-gray-500 mt-1">
                                  <FiClock className="inline mr-1" />
                                  {serviceItem.estimatedTime.value} {serviceItem.estimatedTime.unit}
                                </p>
                              )}
                            </div>
                            <span className="font-bold text-lg ml-4">${serviceItem.price.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                      {!formData.serviceId && (
                        <p className="text-sm text-gray-600 mt-3 text-center">
                          Please select a service to continue
                        </p>
                      )}
                    </div>
                  )}

                  {services.length === 0 && (
                    <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
                      <p className="text-sm text-yellow-800">
                        This tailor has no services available yet. Please select a different tailor.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-4 border-t">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        // Refresh services before showing the list
                        await fetchServiceDetails();
                        toast.success('Services refreshed');
                      }}
                      className="btn-secondary text-sm"
                      title="Refresh services"
                    >
                      Refresh Services
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, tailorId: '', serviceId: '' }));
                        setTailor(null);
                        setServices([]);
                        setService(null);
                        setCurrentStep(1);
                      }}
                      className="btn-secondary"
                    >
                      ← Change Tailor
                    </button>
                  </div>
                  {services.length > 0 && formData.serviceId ? (
                    <button
                      type="button"
                      onClick={handleAcknowledgeTailor}
                      className="btn-primary"
                    >
                      Acknowledge & Continue →
                    </button>
                  ) : services.length > 0 ? (
                    <button
                      type="button"
                      disabled
                      className="btn-primary opacity-50 cursor-not-allowed"
                    >
                      Select a Service First
                    </button>
                  ) : null}
                </div>
              </div>
            )}

            {/* Step 3: Measurements */}
            {currentStep === 3 && (
              <div className="card space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold mb-2">Step 3: Your Measurements</h2>
                  <p className="text-gray-600">Please provide your measurements for your order.</p>
                </div>

                {/* Measurements Section */}
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Measurements <span className="text-gray-500 font-normal">(Required for accurate sizing)</span>
                  </label>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="profile"
                        checked={!useManualMeasurements}
                        onChange={() => setUseManualMeasurements(false)}
                        className="form-radio"
                      />
                        <label htmlFor="profile" className="text-sm font-medium">
                        Use Saved Profile
                      </label>
                    </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="manual"
                          checked={useManualMeasurements}
                          onChange={() => setUseManualMeasurements(true)}
                          className="form-radio"
                        />
                        <label htmlFor="manual" className="text-sm font-medium">
                          Enter Measurements Manually
                        </label>
                      </div>
                    </div>

                    {!useManualMeasurements && (
                      <div className="space-y-3">
                        {measurements.length > 0 ? (
                          <div className="space-y-3">
                            <select
                              className="input-field"
                              value={selectedProfileId}
                              onChange={(e) => setSelectedProfileId(e.target.value)}
                              required
                            >
                              <option value="">Select a measurement profile</option>
                              {measurements.map(m => (
                                <option key={m._id} value={m._id}>
                                  {m.profileName} ({m.category} - {m.itemType}){m.isDefault ? ' (Default)' : ''}
                                </option>
                              ))}
                            </select>
                            
                            {selectedProfileId && (
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="font-semibold text-blue-900">Selected Profile</h4>
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    Verified
                                  </span>
                                </div>
                                
                                <div className="bg-white p-2 rounded border mb-3">
                                  <span className="text-xs font-medium text-gray-700">
                                    {measurements.find(m => m._id === selectedProfileId)?.category} - {measurements.find(m => m._id === selectedProfileId)?.itemType}
                                  </span>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  {Object.entries(
                                    measurements.find(m => m._id === selectedProfileId)?.measurements || {}
                                  )
                                    .filter(([_, v]) => v)
                                    .map(([key, value]) => (
                                      <div key={key} className="flex justify-between items-center bg-white p-2 rounded border">
                                        <span className="capitalize text-gray-600">{key}:</span>
                                        <span className="font-medium">{value}"</span>
                                      </div>
                                    ))}
                                </div>
                                
                                <div className="mt-3 pt-3 border-t border-blue-200">
                                  <p className="text-xs text-blue-700">
                                    ✅ Using verified measurement profile for accurate fitting
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-blue-800 mb-3">
                              <span className="font-semibold">No saved measurement profiles found.</span> Creating a profile helps ensure consistent, accurate fittings.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-3">
                              <Link
                                to="/customer/measurements"
                                className="btn-primary text-sm flex-1 text-center"
                              >
                                Create Measurement Profile
                              </Link>
                              <button
                                type="button"
                                onClick={() => setUseManualMeasurements(true)}
                                className="btn-secondary text-sm flex-1"
                              >
                                Enter Measurements Manually
                              </button>
                            </div>
                            
                            <div className="mt-3 pt-3 border-t border-blue-200">
                              <p className="text-xs text-blue-700">
                                💡 Tip: Save your measurements for faster future orders
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {useManualMeasurements && (
                      React.createElement('div', { className: 'bg-white border border-gray-200 rounded-lg p-6' },
                        React.createElement('div', { className: 'mb-6' },
                          React.createElement('h3', { className: 'text-lg font-medium text-gray-900 mb-2' }, 'Body Measurements'),
                          React.createElement('p', { className: 'text-sm text-gray-600' },
                            'Please provide your measurements in inches. For best results, have someone help you take these measurements.',
                            React.createElement('button', {
                              type: 'button',
                              className: 'ml-2 text-blue-600 hover:text-blue-800 text-sm font-medium',
                              onClick: () => window.open('/measurement-guide', '_blank')
                            }, 'How to measure? ↗')
                          ),
                        ),

                        React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-6' },
                          // Required Measurements
                          React.createElement('div', { className: 'space-y-4' },
                            React.createElement('h4', { className: 'text-sm font-medium text-gray-700 border-b pb-2' }, 'Essential Measurements'),
                            
                            [
                              { 
                                key: 'chest', 
                                label: 'Chest', 
                                placeholder: 'Around the fullest part', 
                                min: 20, 
                                max: 60,
                                required: true
                              },
                              { 
                                key: 'waist', 
                                label: 'Waist', 
                                placeholder: 'Around natural waistline', 
                                min: 20, 
                                max: 70,
                                required: true
                              },
                              { 
                                key: 'hips', 
                                label: 'Hips', 
                                placeholder: 'Around the fullest part', 
                                min: 20, 
                                max: 70,
                                required: true
                              },
                              { 
                                key: 'height', 
                                label: 'Height', 
                                placeholder: 'Your height in inches', 
                                min: 30, 
                                max: 90,
                                required: true
                              }
                            ].map(function({ key, label, placeholder, min, max, required }) {
                              const inputClasses = [
                                'w-full', 'px-3', 'py-2', 'border', 'rounded-md', 'shadow-sm',
                                'focus:ring-blue-500', 'focus:border-blue-500',
                                manualMeasurements[key] && 
                                (parseFloat(manualMeasurements[key]) < min || 
                                 parseFloat(manualMeasurements[key]) > max)
                                  ? 'border-red-500' 
                                  : 'border-gray-300'
                              ].join(' ');
                              
                              return React.createElement('div', { key: key, className: 'space-y-1' },
                                React.createElement('div', { className: 'flex justify-between items-center' },
                                  React.createElement('label', { className: 'block text-sm font-medium text-gray-700' },
                                    label,
                                    required && React.createElement('span', { className: 'text-red-500' }, ' *')
                                  ),
                                  React.createElement('span', { className: 'text-xs text-gray-500' }, min + '-' + max + ' in')
                                ),
                                React.createElement('div', { className: 'relative' },
                                  React.createElement('input', {
                                    type: 'number',
                                    step: '0.5',
                                    min: min,
                                    max: max,
                                    className: inputClasses,
                                    value: manualMeasurements[key] || '',
                                    onChange: function(e) {
                                      const value = e.target.value;
                                      if (value === '' || /^\d*\.?\d{0,1}$/.test(value)) {
                                        setManualMeasurements({ 
                                          ...manualMeasurements, 
                                          [key]: value 
                                        });
                                      }
                                    },
                                    placeholder: placeholder,
                                    required: required
                                  }),
                                  React.createElement('div', { className: 'absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none' },
                                    React.createElement('span', { className: 'text-gray-500 text-sm' }, 'in')
                                  )
                                ),
                                manualMeasurements[key] && 
                                (parseFloat(manualMeasurements[key]) < min || 
                                 parseFloat(manualMeasurements[key]) > max) &&
                                  React.createElement('p', { className: 'text-xs text-red-600' },
                                    label + ' should be between ' + min + ' and ' + max + ' inches'
                                  )
                              );
                            })
                          ),

                          // Additional Measurements
                          React.createElement('div', { className: 'space-y-4' },
                            React.createElement('h4', { className: 'text-sm font-medium text-gray-700 border-b pb-2' }, 'Additional Measurements'),
                            React.createElement('div', { className: 'grid grid-cols-1 gap-4' },
                              [
                                { key: 'shoulders', label: 'Shoulders', placeholder: 'Across back', min: 10, max: 30 },
                                { key: 'sleeveLength', label: 'Sleeve Length', placeholder: 'Shoulder to wrist', min: 15, max: 40 },
                                { key: 'shirtLength', label: 'Shirt Length', placeholder: 'Base of neck to hem', min: 20, max: 45 },
                                { key: 'neck', label: 'Neck', placeholder: 'Around neck base', min: 10, max: 25 },
                                { key: 'wrist', label: 'Wrist', placeholder: 'Around wrist', min: 5, max: 12 },
                                { key: 'inseam', label: 'Inseam', placeholder: 'Crotch to ankle', min: 20, max: 40 },
                                { key: 'outseam', label: 'Outseam', placeholder: 'Waist to ankle', min: 25, max: 50 },
                                { key: 'thigh', label: 'Thigh', placeholder: 'Around fullest part', min: 15, max: 40 },
                                { key: 'ankle', label: 'Ankle', placeholder: 'Around ankle', min: 7, max: 16 }
                              ].map(function({ key, label, placeholder, min, max }) {
                                const inputClasses = [
                                  'w-full', 'px-3', 'py-2', 'border', 'rounded-md', 'shadow-sm',
                                  'focus:ring-blue-500', 'focus:border-blue-500',
                                  manualMeasurements[key] && 
                                  (parseFloat(manualMeasurements[key]) < min || 
                                   parseFloat(manualMeasurements[key]) > max)
                                    ? 'border-red-500' 
                                    : 'border-gray-300'
                                ].join(' ');
                                
                                return React.createElement('div', { key: key, className: 'space-y-1' },
                                  React.createElement('div', { className: 'flex justify-between items-center' },
                                    React.createElement('label', { className: 'block text-sm font-medium text-gray-700' }, label),
                                    React.createElement('span', { className: 'text-xs text-gray-500' }, min + '-' + max + ' in')
                                  ),
                                  React.createElement('div', { className: 'relative' },
                                    React.createElement('input', {
                                      type: 'number',
                                      step: '0.5',
                                      min: min,
                                      max: max,
                                      className: inputClasses,
                                      value: manualMeasurements[key] || '',
                                      onChange: function(e) {
                                        const value = e.target.value;
                                        if (value === '' || /^\d*\.?\d{0,1}$/.test(value)) {
                                          setManualMeasurements({ 
                                            ...manualMeasurements, 
                                            [key]: value 
                                          });
                                        }
                                      },
                                      placeholder: placeholder
                                    }),
                                    React.createElement('div', { className: 'absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none' },
                                      React.createElement('span', { className: 'text-gray-500 text-sm' }, 'in')
                                    )
                                  ),
                                  manualMeasurements[key] && 
                                  (parseFloat(manualMeasurements[key]) < min || 
                                   parseFloat(manualMeasurements[key]) > max) &&
                                    React.createElement('p', { className: 'text-xs text-red-600' },
                                      label + ' should be between ' + min + ' and ' + max + ' inches'
                                    )
                                );
                              })
                            )
                          )
                        ),
                        
                        React.createElement('div', { key: 'measurement-helper', className: 'mt-6 pt-4 border-t' },
                          React.createElement('p', { className: 'text-xs text-gray-500' },
                            'Your measurements will be saved and can be used for future orders. ' +
                            'We recommend saving this profile for faster checkout next time.'
                          )
                        ),
                        
                        // Real-time measurement validation
                        React.createElement('div', { key: 'measurement-validation', className: 'mt-4 pt-3 border-t' },
                          React.createElement('div', { className: 'flex items-center justify-between text-sm' },
                            React.createElement('span', { className: 'text-gray-600' }, 'Measurements entered:'),
                            React.createElement('span', { className: 'font-medium' },
                              Object.values(manualMeasurements).filter(function(v) { return v && v.trim() !== ''; }).length + ' of 12'
                            )
                          ),
                          React.createElement('div', { className: 'w-full bg-gray-200 rounded-full h-2 mt-1' },
                            React.createElement('div', {
                              className: 'bg-blue-600 h-2 rounded-full',
                              style: {
                                width: ((Object.values(manualMeasurements).filter(function(v) { return v && v.trim() !== ''; }).length / 12) * 100) + '%'
                              }
                            })
                          )
                        )
                      )
                    )}

                  </div>
                </div>

                <div className="flex justify-between pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="btn-secondary"
                  >
                    ← Back to Acknowledge Tailor
                  </button>
                  <button
                    type="button"
                    onClick={handleMeasurementsNext}
                    className="btn-primary"
                  >
                    Next: Order Details →
                  </button>
                </div>
              </div>
            )}


            {/* Step 4: Order Details */}
            {currentStep === 4 && service && tailor && (
              <form onSubmit={handleSubmit} className="card space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold mb-2">Step 4: Order Details</h2>
                  <p className="text-gray-600">Complete your order with delivery and additional information.</p>
                </div>

                {/* Service Summary */}
                {service && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sticky top-4 z-10">
                    <h3 className="font-semibold text-blue-900 mb-3">Order Summary</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Service:</span>
                        <span className="font-medium">{service.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tailor:</span>
                        <span className="font-medium">{tailor.businessName}</span>
                      </div>
                      {service.description && (
                        <div className="text-xs text-gray-600 italic pb-2 border-b">
                          {service.description}
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-600">Base Price:</span>
                        <span className="font-medium">${service.price.toFixed(2)}</span>
                      </div>
                      {discount && (
                        <>
                          <div className="flex justify-between text-green-700">
                            <span className="flex items-center">
                              <FiTag className="mr-1" />
                              Discount ({discount.code}):
                            </span>
                            <span className="font-semibold">-${discount.discountAmount.toFixed(2)}</span>
                          </div>
                          {discount.type === 'percentage' && (
                            <div className="text-xs text-gray-500 ml-5">
                              {discount.value}% off
                            </div>
                          )}
                        </>
                      )}
                      <div className="flex justify-between pt-2 border-t border-blue-200 font-bold text-lg">
                        <span className="text-blue-900">Total:</span>
                        <span className="text-blue-900">${getFinalPrice().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Show measurements summary (read-only) */}
                {measurementsCompleted && (
                  <div className="border border-green-200 rounded-lg p-4 bg-green-50">
                    <h3 className="font-semibold text-green-900 mb-2">Your Measurements (Step 3)</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {Object.entries(formData.measurements || {})
                        .filter(([_, v]) => v)
                        .map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="capitalize text-gray-600">{key}:</span>
                            <span className="font-medium">{value}"</span>
                          </div>
                        ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-xs text-blue-600 hover:text-blue-800 underline mt-2"
                    >
                      Edit measurements
                    </button>
                  </div>
                )}

                {/* Fabric Details */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fabric Details (Optional)
                  </label>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Fabric Name</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.fabric.name}
                        onChange={(e) => setFormData({
                          ...formData,
                          fabric: { ...formData.fabric, name: e.target.value }
                        })}
                        placeholder="e.g. Cotton"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Color</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.fabric.color}
                        onChange={(e) => setFormData({
                          ...formData,
                          fabric: { ...formData.fabric, color: e.target.value }
                        })}
                        placeholder="e.g. Navy Blue"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Supplier</label>
                      <input
                        type="text"
                        className="input-field"
                        value={formData.fabric.supplier}
                        onChange={(e) => setFormData({
                          ...formData,
                          fabric: { ...formData.fabric, supplier: e.target.value }
                        })}
                        placeholder="Optional"
                      />
                    </div>
                  </div>
                </div>

                {/* Delivery Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FiCalendar className="inline mr-1" />
                    Delivery Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    className="input-field"
                    value={formData.deliveryDate}
                    onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                    min={(() => {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      return tomorrow.toISOString().split('T')[0];
                    })()}
                    max={(() => {
                      const maxDate = new Date();
                      maxDate.setFullYear(maxDate.getFullYear() + 1);
                      return maxDate.toISOString().split('T')[0];
                    })()}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Must be at least 1 day from today and within 1 year
                  </p>
                </div>

                {/* Delivery Address */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                    <FiMapPin className="inline mr-1" />
                    Delivery Address (Optional)
                  </label>
                    {savedAddress && (savedAddress.street || savedAddress.city) && (
                      <button
                        type="button"
                        onClick={useSavedAddress}
                        className="text-xs text-blue-600 hover:text-blue-800 underline"
                      >
                        Use Saved Address
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Street Address"
                      value={formData.deliveryAddress.street}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryAddress: { ...formData.deliveryAddress, street: e.target.value }
                      })}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="City"
                      value={formData.deliveryAddress.city}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryAddress: { ...formData.deliveryAddress, city: e.target.value }
                      })}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="State"
                      value={formData.deliveryAddress.state}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryAddress: { ...formData.deliveryAddress, state: e.target.value }
                      })}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Zip Code"
                      value={formData.deliveryAddress.zipCode}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryAddress: { ...formData.deliveryAddress, zipCode: e.target.value }
                      })}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Country"
                      value={formData.deliveryAddress.country}
                      onChange={(e) => setFormData({
                        ...formData,
                        deliveryAddress: { ...formData.deliveryAddress, country: e.target.value }
                      })}
                    />
                  </div>
                </div>

                {/* Special Instructions */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    className="input-field"
                    placeholder="e.g. Please use a specific fabric color"
                    value={formData.specialInstructions}
                    onChange={(e) => setFormData({ ...formData, specialInstructions: e.target.value })}
                  />
                </div>

                {/* Discount Code */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Discount Code (Optional)
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Enter discount code"
                      value={formData.discountCode}
                      onChange={(e) => setFormData({ ...formData, discountCode: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={validateDiscountCode}
                      className="btn-secondary"
                      disabled={validatingDiscount}
                    >
                      {validatingDiscount ? 'Validating...' : 'Apply'}
                    </button>
                    {discount && (
                      <button
                        type="button"
                        onClick={removeDiscount}
                        className="btn-secondary"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {/* Save Address to Profile */}
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="save-address"
                    checked={saveAddressToProfile}
                    onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                    className="form-checkbox"
                  />
                  <label htmlFor="save-address" className="text-sm font-medium">
                    Save this address to my profile
                  </label>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Placing Order...' : 'Place Order'}
                  </button>
                </div>
              </form>
            )}

            {/* Step 5: Confirmation */}
            {currentStep === 5 && orderSummary && (
              <div className="card space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold mb-2">Step 5: Confirm Order</h2>
                  <p className="text-gray-600">Please review your order details and confirm to place the order.</p>
                </div>

                {/* Service Summary */}
                {service && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sticky top-4 z-10">
                    <h3 className="font-semibold text-blue-900 mb-3">Order Summary</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Service:</span>
                        <span className="font-medium">{service.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Tailor:</span>
                        <span className="font-medium">{tailor.businessName}</span>
                      </div>
                      {service.description && (
                        <div className="text-xs text-gray-600 italic pb-2 border-b">
                          {service.description}
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-600">Base Price:</span>
                        <span className="font-medium">${service.price.toFixed(2)}</span>
                      </div>
                      {discount && (
                        <>
                          <div className="flex justify-between text-green-700">
                            <span className="flex items-center">
                              <FiTag className="mr-1" />
                              Discount ({discount.code}):
                            </span>
                            <span className="font-semibold">-${discount.discountAmount.toFixed(2)}</span>
                          </div>
                          {discount.type === 'percentage' && (
                            <div className="text-xs text-gray-500 ml-5">
                              {discount.value}% off
                            </div>
                          )}
                        </>
                      )}
                      <div className="flex justify-between pt-2 border-t border-blue-200 font-bold text-lg">
                        <span className="text-blue-900">Total:</span>
                        <span className="text-blue-900">${getFinalPrice().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Show measurements summary (read-only) */}
                {measurementsCompleted && (
                  <div className="border border-green-200 rounded-lg p-4 bg-green-50">
                    <h3 className="font-semibold text-green-900 mb-2">Your Measurements (Step 3)</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {Object.entries(formData.measurements || {})
                        .filter(([_, v]) => v)
                        .map(([key, value]) => (
                          <div key={key} className="flex justify-between">
                            <span className="capitalize text-gray-600">{key}:</span>
                            <span className="font-medium">{value}"</span>
                          </div>
                        ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-xs text-blue-600 hover:text-blue-800 underline mt-2"
                    >
                      Edit measurements
                    </button>
                  </div>
                )}

                {/* Fabric Details */}
                {formData.fabric.name || formData.fabric.color || formData.fabric.supplier ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-2">Fabric Details (Optional)</h3>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      {formData.fabric.name && (
                        <div>
                          <span className="capitalize text-gray-600">Fabric Name:</span>
                          <span className="font-medium">{formData.fabric.name}</span>
                        </div>
                      )}
                      {formData.fabric.color && (
                        <div>
                          <span className="capitalize text-gray-600">Color:</span>
                          <span className="font-medium">{formData.fabric.color}</span>
                        </div>
                      )}
                      {formData.fabric.supplier && (
                        <div>
                          <span className="capitalize text-gray-600">Supplier:</span>
                          <span className="font-medium">{formData.fabric.supplier}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Delivery Date */}
                {formData.deliveryDate ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-2">Delivery Date</h3>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{formData.deliveryDate}</span>
                    </div>
                  </div>
                ) : null}

                {/* Delivery Address */}
                {formData.deliveryAddress.street || formData.deliveryAddress.city ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-2">Delivery Address (Optional)</h3>
                    <div className="space-y-2 text-sm">
                      {formData.deliveryAddress.street && (
                        <div>
                          <span className="capitalize text-gray-600">Street:</span>
                          <span className="font-medium">{formData.deliveryAddress.street}</span>
                        </div>
                      )}
                      {formData.deliveryAddress.city && (
                        <div>
                          <span className="capitalize text-gray-600">City:</span>
                          <span className="font-medium">{formData.deliveryAddress.city}</span>
                        </div>
                      )}
                      {formData.deliveryAddress.state && (
                        <div>
                          <span className="capitalize text-gray-600">State:</span>
                          <span className="font-medium">{formData.deliveryAddress.state}</span>
                        </div>
                      )}
                      {formData.deliveryAddress.zipCode && (
                        <div>
                          <span className="capitalize text-gray-600">Zip Code:</span>
                          <span className="font-medium">{formData.deliveryAddress.zipCode}</span>
                        </div>
                      )}
                      {formData.deliveryAddress.country && (
                        <div>
                          <span className="capitalize text-gray-600">Country:</span>
                          <span className="font-medium">{formData.deliveryAddress.country}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Special Instructions */}
                {formData.specialInstructions ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold text-gray-900 mb-2">Special Instructions (Optional)</h3>
                    <div className="text-sm">
                      {formData.specialInstructions}
                    </div>
                  </div>
                ) : null}

                {/* Confirm Button */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmOrder}
                    className="btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Placing Order...' : 'Confirm & Place Order'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Confirmation */}
            {currentStep === 5 && orderSummary && (
              <div className="card space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-2xl font-bold mb-2">Review Your Order</h2>
                  <p className="text-gray-600">Please review all details before confirming your order</p>
                </div>

                {/* Service & Tailor */}
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-3">Service Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Service:</span>
                      <span className="font-medium">{orderSummary.service.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tailor:</span>
                      <span className="font-medium">{orderSummary.tailor.businessName}</span>
                    </div>
                    {orderSummary.service.description && (
                      <div className="pt-2 border-t">
                        <span className="text-gray-600">Description:</span>
                        <p className="text-gray-700 mt-1">{orderSummary.service.description}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Measurements */}
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-3 flex items-center">
                    <span className="mr-2">📏</span>
                    Measurements
                  </h3>
                  {orderSummary.measurementProfile ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between bg-white p-3 rounded border">
                        <div>
                          <span className="text-sm font-medium text-gray-900">Profile:</span>
                          <span className="ml-2 text-sm font-semibold text-blue-600">{orderSummary.measurementProfile.profileName}</span>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Saved Profile
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded border">
                        <span className="text-xs font-medium text-gray-700">
                          {orderSummary.measurementProfile.category} - {orderSummary.measurementProfile.itemType}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                        {Object.entries(orderSummary.measurements || {})
                          .filter(([_, v]) => v)
                          .map(([key, value]) => (
                            <div key={key} className="flex justify-between items-center bg-white p-2 rounded border text-sm">
                              <span className="capitalize text-gray-600">{key}:</span>
                              <span className="font-medium">{value}"</span>
                            </div>
                          ))}
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs text-gray-500">
                          ✅ Using verified measurement profile for accurate fitting
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between bg-white p-3 rounded border">
                        <div>
                          <span className="text-sm font-medium text-gray-900">Manual Entry</span>
                        </div>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Custom
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                        {Object.entries(orderSummary.measurements || {})
                          .filter(([_, v]) => v)
                          .map(([key, value]) => (
                            <div key={key} className="flex justify-between items-center bg-white p-2 rounded border text-sm">
                              <span className="capitalize text-gray-600">{key}:</span>
                              <span className="font-medium">{value}"</span>
                            </div>
                          ))}
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs text-gray-500">
                          ℹ️ These measurements will be used by the tailor for precise fitting
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Fabric */}
                {(orderSummary.fabric.name || orderSummary.fabric.color || orderSummary.fabric.supplier) && (
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold mb-3">Fabric Details</h3>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      {orderSummary.fabric.name && (
                        <div>
                          <span className="text-gray-600">Name:</span>
                          <span className="ml-2 font-medium">{orderSummary.fabric.name}</span>
                        </div>
                      )}
                      {orderSummary.fabric.color && (
                        <div>
                          <span className="text-gray-600">Color:</span>
                          <span className="ml-2 font-medium">{orderSummary.fabric.color}</span>
                        </div>
                      )}
                      {orderSummary.fabric.supplier && (
                        <div>
                          <span className="text-gray-600">Supplier:</span>
                          <span className="ml-2 font-medium">{orderSummary.fabric.supplier}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Delivery */}
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-3">Delivery Information</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Delivery Date:</span>
                      <span className="font-medium">{new Date(orderSummary.deliveryDate).toLocaleDateString()}</span>
                    </div>
                    {(orderSummary.deliveryAddress.street || orderSummary.deliveryAddress.city) && (
                      <div className="pt-2 border-t">
                        <span className="text-gray-600">Address:</span>
                        <p className="text-gray-700 mt-1">
                          {[
                            orderSummary.deliveryAddress.street,
                            orderSummary.deliveryAddress.city,
                            orderSummary.deliveryAddress.state,
                            orderSummary.deliveryAddress.zipCode,
                            orderSummary.deliveryAddress.country
                          ].filter(Boolean).join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Special Instructions */}
                {orderSummary.specialInstructions && (
                  <div className="border rounded-lg p-4 bg-gray-50">
                    <h3 className="font-semibold mb-2">Special Instructions</h3>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{orderSummary.specialInstructions}</p>
                  </div>
                )}

                {/* Pricing Summary */}
                <div className="border-2 border-blue-200 rounded-lg p-4 bg-blue-50">
                  <h3 className="font-semibold text-blue-900 mb-3">Price Summary</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Base Price:</span>
                      <span className="font-medium">${orderSummary.basePrice.toFixed(2)}</span>
                    </div>
                    {orderSummary.discount && (
                      <div className="flex justify-between text-green-700">
                        <span className="flex items-center">
                          <FiTag className="mr-1" />
                          Discount ({orderSummary.discount.code}):
                        </span>
                        <span className="font-semibold">-${orderSummary.discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-blue-200 font-bold text-lg">
                      <span className="text-blue-900">Total Amount:</span>
                      <span className="text-blue-900">${orderSummary.finalPrice.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-4 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="btn-secondary flex-1"
                    disabled={loading}
                  >
                    ← Edit Order
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmOrder}
                    disabled={loading}
                    className="btn-primary flex-1"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline-block"></div>
                        Placing Order...
                      </>
                    ) : (
                      'Confirm & Place Order'
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default PlaceOrder;