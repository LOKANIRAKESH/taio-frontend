import React, { useEffect, useState } from 'react';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../config/axios';
import toast from 'react-hot-toast';

// Define measurement templates based on category and item type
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

// Define measurement ranges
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

const Measurements = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const [form, setForm] = useState({
    profileName: '',
    category: 'Menswear', // Default category
    itemType: 'Shirt', // Default item type
    measurements: {
      chest: '',
      waist: '',
      hips: '',
      shoulders: '',
      sleeveLength: '',
      shirtLength: '',
      inseam: '',
      outseam: '',
      thigh: '',
      neck: '',
      wrist: '',
      ankle: '',
      height: ''
    },
    notes: '',
    isDefault: false,
    unit: 'inches' // Default to inches
  });
  const [actionLoading, setActionLoading] = useState({}); // Track loading state for individual actions

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers/measurements');
      setList(res.data.measurements || []);
    } catch (e) {
      console.error('Failed to load measurements:', e);
      toast.error('Failed to load measurements: ' + (e.response?.data?.message || e.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Add a small delay to ensure component is fully mounted
    const timer = setTimeout(() => {
      load();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  // Function to populate form with existing measurement data for editing
  const editMeasurement = (measurement) => {
    setForm({
      profileName: measurement.profileName,
      category: measurement.category || 'Menswear',
      itemType: measurement.itemType || 'Shirt',
      measurements: { ...measurement.measurements },
      notes: measurement.notes || '',
      isDefault: measurement.isDefault || false,
      unit: measurement.unit || 'inches',
      _id: measurement._id // Store ID for update operation
    });
    
    // Scroll to the form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!form.profileName.trim()) {
      toast.error('Profile name is required');
      return;
    }
    
    // Get required measurements for this category and item type
    const template = measurementTemplates[form.category]?.[form.itemType] || 
                    measurementTemplates[form.category]?.Shirt || 
                    ['chest', 'waist'];
    
    // Validate at least one required measurement is provided
    const hasRequiredMeasurement = template.some(field => 
      form.measurements[field] && parseFloat(form.measurements[field]) > 0
    );
    
    if (!hasRequiredMeasurement) {
      toast.error(`At least one of the required measurements for ${form.category} ${form.itemType} is required: ${template.join(', ')}`);
      return;
    }
    
    // Validate measurement ranges
    for (const [key, value] of Object.entries(form.measurements)) {
      if (value && value !== '') {
        const numValue = parseFloat(value);
        const range = measurementRanges[key];
        
        if (range && (numValue < range.min || numValue > range.max)) {
          toast.error(`${range.label} should be between ${range.min} and ${range.max} ${form.unit}`);
          return;
        }
      }
    }
    
    try {
      const payload = {
        profileName: form.profileName,
        category: form.category,
        itemType: form.itemType,
        measurements: form.measurements,
        notes: form.notes,
        isDefault: !!form.isDefault,
        unit: form.unit
      };
      
      if (form._id) {
        // Update existing measurement
        await api.put(`/customers/measurements/${form._id}`, payload);
        toast.success('Measurement profile updated successfully');
      } else {
        // Create new measurement
        await api.post('/customers/measurements', payload);
        toast.success('Measurement profile saved successfully');
      }
      
      setForm({ 
        profileName: '', 
        category: 'Menswear',
        itemType: 'Shirt',
        measurements: {
          chest: '',
          waist: '',
          hips: '',
          shoulders: '',
          sleeveLength: '',
          shirtLength: '',
          inseam: '',
          outseam: '',
          thigh: '',
          neck: '',
          wrist: '',
          ankle: '',
          height: ''
        }, 
        notes: '', 
        isDefault: false,
        unit: 'inches'
      });
      load();
    } catch (e) {
      console.error('Failed to save measurements:', e);
      toast.error(e.response?.data?.message || 'Failed to save measurements');
    }
  };

  const setDefault = async (m) => {
    // Set loading state for this specific profile
    setActionLoading(prev => ({ ...prev, [m._id]: 'default' }));
    
    try {
      // Update the profile to set it as default
      // The backend will automatically unset other defaults
      await api.put(`/customers/measurements/${m._id}`, { 
        profileName: m.profileName, 
        category: m.category,
        itemType: m.itemType,
        measurements: m.measurements, 
        notes: m.notes, 
        isDefault: true,
        unit: m.unit || 'inches'
      });
      toast.success('Default profile set successfully');
      load(); // Refresh the list
    } catch (e) {
      toast.error('Failed to set default profile: ' + (e.response?.data?.message || 'Unknown error'));
    } finally {
      // Clear loading state
      setActionLoading(prev => {
        const newState = { ...prev };
        delete newState[m._id];
        return newState;
      });
    }
  };

  // Add delete functionality
  const deleteMeasurement = async (id, profileName) => {
    if (!window.confirm(`Are you sure you want to delete the measurement profile "${profileName}"? This action cannot be undone.`)) {
      return;
    }
    
    // Set loading state for this specific profile
    setActionLoading(prev => ({ ...prev, [id]: 'delete' }));
    
    try {
      await api.delete(`/customers/measurements/${id}`);
      toast.success('Measurement profile deleted successfully');
      load(); // Refresh the list
    } catch (e) {
      console.error('Failed to delete measurement:', e);
      toast.error(e.response?.data?.message || 'Failed to delete measurement profile');
    } finally {
      // Clear loading state
      setActionLoading(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
    }
  };

  // Handle measurement input changes with validation
  const handleMeasurementChange = (field, value) => {
    // Allow only numbers and decimal points
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      setForm({
        ...form,
        measurements: {
          ...form.measurements,
          [field]: value
        }
      });
    }
  };

  // Real-time validation for measurements
  const validateMeasurement = (field, value) => {
    if (!value || value.trim() === '') return null;
    
    const range = measurementRanges[field];
    if (!range) return null;
    
    const numValue = parseFloat(value);
    if (isNaN(numValue)) {
      return `Invalid value for ${range.label}: must be a number`;
    }
    
    if (numValue < range.min || numValue > range.max) {
      return `${range.label} should be between ${range.min} and ${range.max} ${form.unit}`;
    }
    
    return null;
  };

  // Get real-time validation messages
  const getValidationMessages = () => {
    const messages = [];
    Object.entries(form.measurements).forEach(([field, value]) => {
      const error = validateMeasurement(field, value);
      if (error) {
        messages.push(error);
      }
    });
    return messages;
  };

  // Get required measurements for current form selection
  const getRequiredMeasurements = () => {
    return measurementTemplates[form.category]?.[form.itemType] || 
           measurementTemplates[form.category]?.Shirt || 
           ['chest', 'waist'];
  };

  // Get all possible measurements for the current category
  const getAllMeasurementsForCategory = () => {
    const measurements = new Set();
    
    // Get all measurements for this category
    const categoryTemplates = measurementTemplates[form.category];
    if (categoryTemplates) {
      Object.values(categoryTemplates).forEach(template => {
        template.forEach(measurement => measurements.add(measurement));
      });
    }
    
    // If no category-specific measurements, use all
    if (measurements.size === 0) {
      Object.values(measurementRanges).forEach(range => measurements.add(range.label.toLowerCase()));
    }
    
    return Array.from(measurements);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Measurement Profiles</h1>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">
                  {form._id ? 'Edit Profile' : 'Create New Profile'}
                </h2>
                {form._id && (
                  <button
                    onClick={() => setForm({
                      profileName: '',
                      category: 'Menswear',
                      itemType: 'Shirt',
                      measurements: {
                        chest: '',
                        waist: '',
                        hips: '',
                        shoulders: '',
                        sleeveLength: '',
                        shirtLength: '',
                        inseam: '',
                        outseam: '',
                        thigh: '',
                        neck: '',
                        wrist: '',
                        ankle: '',
                        height: ''
                      },
                      notes: '',
                      isDefault: false,
                      unit: 'inches'
                    })}
                    className="text-sm text-gray-600 hover:text-gray-800"
                  >
                    Cancel Edit
                  </button>
                )}
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {list.length} profiles
                </span>
              </div>
              
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Profile Name *</label>
                  <input 
                    className="input-field" 
                    value={form.profileName} 
                    onChange={(e) => setForm({ ...form, profileName: e.target.value })} 
                    required 
                    placeholder="e.g., Everyday Suit, Formal Wear"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Category *</label>
                    <select 
                      className="input-field"
                      value={form.category}
                      onChange={(e) => {
                        const newCategory = e.target.value;
                        const newItemType = Object.keys(measurementTemplates[newCategory] || {})[0] || 'Shirt';
                        setForm({ 
                          ...form, 
                          category: newCategory,
                          itemType: newItemType,
                          measurements: {
                            chest: '',
                            waist: '',
                            hips: '',
                            shoulders: '',
                            sleeveLength: '',
                            shirtLength: '',
                            inseam: '',
                            outseam: '',
                            thigh: '',
                            neck: '',
                            wrist: '',
                            ankle: '',
                            height: ''
                          }
                        });
                      }}
                    >
                      <option value="Menswear">Menswear</option>
                      <option value="Womenswear">Womenswear</option>
                      <option value="Kids">Kids</option>
                      <option value="Formal">Formal</option>
                      <option value="Casual">Casual</option>
                      <option value="Traditional">Traditional</option>
                      <option value="Accessories">Accessories</option>
                      <option value="Alterations">Alterations</option>
                      <option value="Custom">Custom</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-1">Item Type *</label>
                    <select 
                      className="input-field"
                      value={form.itemType}
                      onChange={(e) => {
                        setForm({ 
                          ...form, 
                          itemType: e.target.value,
                          measurements: {
                            chest: '',
                            waist: '',
                            hips: '',
                            shoulders: '',
                            sleeveLength: '',
                            shirtLength: '',
                            inseam: '',
                            outseam: '',
                            thigh: '',
                            neck: '',
                            wrist: '',
                            ankle: '',
                            height: ''
                          }
                        });
                      }}
                    >
                      {Object.keys(measurementTemplates[form.category] || {}).map(itemType => (
                        <option key={itemType} value={itemType}>{itemType}</option>
                      ))}
                      {Object.keys(measurementTemplates[form.category] || {}).length === 0 && (
                        <option value="Shirt">Shirt</option>
                      )}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Unit of Measurement</label>
                  <select 
                    className="input-field"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  >
                    <option value="inches">Inches</option>
                    <option value="centimeters">Centimeters</option>
                  </select>
                </div>
                
                <div className="border-b pb-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">Measurements</h3>
                    <span className="text-sm text-gray-500">
                      {Object.values(form.measurements).filter(v => v && v.trim() !== '').length} of {getAllMeasurementsForCategory().length} entered
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Required: {getRequiredMeasurements().join(', ')}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {getAllMeasurementsForCategory().map((measurementKey) => {
                    const range = measurementRanges[measurementKey];
                    if (!range) return null;
                    
                    const isRequired = getRequiredMeasurements().includes(measurementKey);
                    
                    return (
                      <div key={measurementKey}>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          {range.label} {isRequired && <span className="text-red-500">*</span>}
                        </label>
                        <input
                          type="text"
                          className={`input-field ${validateMeasurement(measurementKey, form.measurements[measurementKey]) ? 'border-red-500' : ''}`}
                          value={form.measurements[measurementKey] || ''}
                          onChange={(e) => handleMeasurementChange(measurementKey, e.target.value)}
                          placeholder={`${range.min}-${range.max} ${form.unit}`}
                        />
                        <p className="text-xs text-gray-500 mt-0.5">
                          {range.min}-{range.max} {form.unit === 'inches' ? '"' : 'cm'}
                        </p>
                        {validateMeasurement(measurementKey, form.measurements[measurementKey]) && (
                          <p className="text-xs text-red-500 mt-1">
                            {validateMeasurement(measurementKey, form.measurements[measurementKey])}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">Notes (Optional)</label>
                  <textarea
                    className="input-field"
                    rows="3"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Any special notes about these measurements..."
                  ></textarea>
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isDefault"
                    checked={form.isDefault}
                    onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                    className="form-checkbox"
                  />
                  <label htmlFor="isDefault" className="ml-2 text-sm font-medium">
                    Set as default profile
                  </label>
                </div>
                
                {/* Real-time validation messages */}
                {getValidationMessages().length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-red-800 mb-2">Validation Issues:</h4>
                    <ul className="text-sm text-red-700 list-disc pl-5 space-y-1">
                      {getValidationMessages().map((msg, index) => (
                        <li key={index}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <button type="submit" className="btn-primary w-full">
                  Save Measurement Profile
                </button>
              </form>
            </div>

            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">
                  {list.length === 0 ? 'No Profiles Yet' : 'Saved Profiles'}
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {list.length} profiles
                </span>
              </div>
              
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading profiles...</p>
                </div>
              ) : list.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg">
                  <div className="text-gray-400 mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900">No measurement profiles yet</h3>
                  <p className="mt-1 text-gray-500 mb-4">Create your first profile to get started.</p>
                  <button
                    onClick={() => {
                      // Scroll to the form
                      document.querySelector('.card form').scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="btn-primary"
                  >
                    Create Measurement Profile
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Your Measurement Profiles</h3>
                    <button
                      onClick={() => {
                        // Clear form and scroll to it
                        setForm({
                          profileName: '',
                          category: 'Menswear',
                          itemType: 'Shirt',
                          measurements: {
                            chest: '',
                            waist: '',
                            hips: '',
                            shoulders: '',
                            sleeveLength: '',
                            shirtLength: '',
                            inseam: '',
                            outseam: '',
                            thigh: '',
                            neck: '',
                            wrist: '',
                            ankle: '',
                            height: ''
                          },
                          notes: '',
                          isDefault: false,
                          unit: 'inches'
                        });
                        // Scroll to the form
                        document.querySelector('.card form').scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="btn-primary text-sm"
                    >
                      + Create New Profile
                    </button>
                  </div>
                  {list.map((profile) => (
                    <div key={profile._id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-lg flex items-center">
                            {profile.profileName}
                            {profile.isDefault && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                Default
                              </span>
                            )}
                          </h3>
                          <p className="text-xs text-gray-500 mt-1">
                            {profile.category} - {profile.itemType}
                          </p>
                          <p className="text-xs text-gray-500">
                            Created {new Date(profile.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => editMeasurement(profile)}
                            className="text-xs text-gray-600 hover:text-gray-800"
                          >
                            Edit
                          </button>
                          {actionLoading[profile._id] === 'default' ? (
                            <div className="text-xs text-gray-500">Setting...</div>
                          ) : (
                            <button
                              onClick={() => setDefault(profile)}
                              className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-50"
                              disabled={profile.isDefault || actionLoading[profile._id]}
                            >
                              {profile.isDefault ? 'Default' : 'Set Default'}
                            </button>
                          )}
                          {actionLoading[profile._id] === 'delete' ? (
                            <div className="text-xs text-gray-500">Deleting...</div>
                          ) : (
                            <button
                              onClick={() => deleteMeasurement(profile._id, profile.profileName)}
                              className="text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
                              disabled={actionLoading[profile._id]}
                            >
                              Delete
                            </button>
                          )}

                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {Object.entries(profile.measurements || {})
                          .filter(([_, value]) => value)
                          .slice(0, 6) // Show only first 6 measurements
                          .map(([key, value]) => (
                            <div key={key} className="text-xs bg-gray-50 p-2 rounded">
                              <span className="capitalize text-gray-600">{key}:</span>
                              <span className="ml-1 font-medium">{value}"</span>
                            </div>
                          ))}
                        {Object.keys(profile.measurements || {}).filter(k => profile.measurements[k]).length > 6 && (
                          <div className="text-xs bg-gray-50 p-2 rounded text-center text-gray-500">
                            +{Object.keys(profile.measurements || {}).filter(k => profile.measurements[k]).length - 6} more
                          </div>
                        )}
                      </div>
                      
                      {profile.notes && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-xs text-gray-600 italic">"{profile.notes}"</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Measurements;