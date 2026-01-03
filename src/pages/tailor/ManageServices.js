import React, { useEffect, useState } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiClock } from 'react-icons/fi';

const ManageServices = () => {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category: 'Menswear',
    description: '',
    price: '',
    estimatedTime: {
      value: '',
      unit: 'days'
    },
    estimatedDelivery: '',
    isActive: true
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await api.get('/tailors/services');
      setServices(response.data.services || []);
    } catch (error) {
      console.error('Failed to fetch services:', error);
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = () => {
    setEditingService(null);
    setFormData({
      name: '',
      category: 'Menswear',
      description: '',
      price: '',
      estimatedTime: {
        value: '',
        unit: 'days'
      },
      estimatedDelivery: '',
      isActive: true
    });
    setShowForm(true);
  };

  const handleEditService = (service) => {
    setEditingService(service);
    setFormData({
      name: service.name || '',
      category: service.category || 'Menswear',
      description: service.description || '',
      price: service.price || '',
      estimatedTime: {
        value: service.estimatedTime?.value || '',
        unit: service.estimatedTime?.unit || 'days'
      },
      estimatedDelivery: service.estimatedDelivery || '',
      isActive: service.isActive !== undefined ? service.isActive : true
    });
    setShowForm(true);
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service?')) {
      return;
    }

    try {
      await api.delete(`/tailors/services/${serviceId}`);
      toast.success('Service deleted successfully');
      fetchServices();
    } catch (error) {
      console.error('Failed to delete service:', error);
      toast.error(error.response?.data?.message || 'Failed to delete service');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        toast.error('Service name is required');
        setSubmitting(false);
        return;
      }

      if (!formData.price || parseFloat(formData.price) <= 0) {
        toast.error('Valid price is required');
        setSubmitting(false);
        return;
      }

      const payload = {
        name: formData.name.trim(),
        category: formData.category,
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        estimatedDelivery: formData.estimatedDelivery ? parseInt(formData.estimatedDelivery) : undefined,
        isActive: formData.isActive
      };

      // Add estimatedTime if provided
      if (formData.estimatedTime.value) {
        payload.estimatedTime = {
          value: parseInt(formData.estimatedTime.value),
          unit: formData.estimatedTime.unit
        };
      }

      if (editingService) {
        // Update existing service
        await api.put(`/tailors/services/${editingService._id}`, payload);
        toast.success('Service updated successfully');
      } else {
        // Create new service
        await api.post('/tailors/services', payload);
        toast.success('Service created successfully');
      }

      setShowForm(false);
      setEditingService(null);
      fetchServices();
    } catch (error) {
      console.error('Failed to save service:', error);
      toast.error(error.response?.data?.message || 'Failed to save service');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['Menswear', 'Womenswear', 'Kids', 'Formal', 'Casual', 'Traditional', 'Accessories', 'Alterations', 'Custom', 'Other'];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Manage Services</h1>
            <button onClick={handleAddService} className="btn-primary flex items-center gap-2">
              <FiPlus />
              Add Service
            </button>
          </div>

          {showForm && (
            <div className="card mb-6">
              <div className="flex justify-between items-center mb-4 pb-4 border-b">
                <h2 className="text-2xl font-bold">
                  {editingService ? 'Edit Service' : 'Add New Service'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setEditingService(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <FiX size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Custom Suit"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="input-field"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    className="input-field"
                    rows="3"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe your service..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price ($) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="input-field"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="0.00"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estimated Delivery (days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="input-field"
                      value={formData.estimatedDelivery}
                      onChange={(e) => setFormData({ ...formData, estimatedDelivery: e.target.value })}
                      placeholder="e.g., 7"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estimated Time
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        className="input-field flex-1"
                        value={formData.estimatedTime.value}
                        onChange={(e) => setFormData({
                          ...formData,
                          estimatedTime: { ...formData.estimatedTime, value: e.target.value }
                        })}
                        placeholder="Value"
                      />
                      <select
                        className="input-field w-32"
                        value={formData.estimatedTime.unit}
                        onChange={(e) => setFormData({
                          ...formData,
                          estimatedTime: { ...formData.estimatedTime, unit: e.target.value }
                        })}
                      >
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-end">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="form-checkbox mr-2"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      />
                      <span className="text-sm font-medium text-gray-700">Active</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingService(null);
                    }}
                    className="btn-secondary"
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submitting}
                  >
                    {submitting ? 'Saving...' : editingService ? 'Update Service' : 'Create Service'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="card">
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
                <p className="text-gray-500 mt-4">Loading services...</p>
              </div>
            ) : services.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">No services yet</p>
                <button onClick={handleAddService} className="btn-primary">
                  Add Your First Service
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {services.map((service) => (
                  <div
                    key={service._id}
                    className={`border rounded-lg p-4 ${service.isActive ? '' : 'bg-gray-50 opacity-75'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">{service.name}</h3>
                          {!service.isActive && (
                            <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">Inactive</span>
                          )}
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">{service.category}</span>
                        </div>
                        {service.description && (
                          <p className="text-gray-600 mb-2">{service.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm">
                          <p className="text-black font-semibold text-lg">${parseFloat(service.price).toFixed(2)}</p>
                          {service.estimatedTime?.value && (
                            <span className="text-gray-500 flex items-center">
                              <FiClock className="mr-1" />
                              {service.estimatedTime.value} {service.estimatedTime.unit}
                            </span>
                          )}
                          {service.estimatedDelivery && (
                            <span className="text-gray-500">
                              Delivery: {service.estimatedDelivery} days
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2 ml-4">
                        <button
                          onClick={() => handleEditService(service)}
                          className="btn-secondary text-sm flex items-center gap-1"
                        >
                          <FiEdit2 />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteService(service._id)}
                          className="btn-danger text-sm flex items-center gap-1"
                        >
                          <FiTrash2 />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default ManageServices;
