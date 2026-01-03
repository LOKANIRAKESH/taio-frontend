import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { FiUsers, FiTag, FiEdit, FiPlus, FiStar, FiMail, FiPhone, FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Clients = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showTagsModal, setShowTagsModal] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [tags, setTags] = useState([]);
  const [filter, setFilter] = useState({ status: '', tag: '', search: '' });

  useEffect(() => {
    fetchClients();
  }, [filter]);

  const fetchClients = async () => {
    try {
      const params = {};
      if (filter.status) params.status = filter.status;
      if (filter.tag) params.tag = filter.tag;
      if (filter.search) params.search = filter.search;

      const response = await api.get('/tailors/clients', { params });
      setClients(response.data.clients || []);
    } catch (error) {
      console.error('Failed to fetch clients:', error);
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    try {
      const response = await api.post(`/tailors/clients/${selectedClient._id}/notes`, {
        note: newNote
      });
      setSelectedClient(response.data.client);
      setNewNote('');
      setShowNoteModal(false);
      toast.success('Note added');
      fetchClients();
    } catch (error) {
      toast.error('Failed to add note');
    }
  };

  const handleUpdateTags = async () => {
    try {
      await api.put(`/tailors/clients/${selectedClient._id}/tags`, { tags });
      toast.success('Tags updated');
      setShowTagsModal(false);
      fetchClients();
    } catch (error) {
      toast.error('Failed to update tags');
    }
  };

  const handleStatusChange = async (clientId, status) => {
    try {
      await api.put(`/tailors/clients/${clientId}/status`, { status });
      toast.success('Status updated');
      fetchClients();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const fetchClientDetails = async (clientId) => {
    try {
      const response = await api.get(`/tailors/clients/${clientId}`);
      setSelectedClient(response.data.client);
    } catch (error) {
      console.error('Failed to fetch client details:', error);
    }
  };

  // Get all unique tags
  const allTags = [...new Set(clients.flatMap(c => c.tags || []))];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FiUsers />
              Client Management
            </h1>
          </div>

          {/* Filters */}
          <div className="card mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Search</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Search by name or email..."
                  value={filter.search}
                  onChange={(e) => setFilter({ ...filter, search: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <select
                  className="input-field"
                  value={filter.status}
                  onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="vip">VIP</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tag</label>
                <select
                  className="input-field"
                  value={filter.tag}
                  onChange={(e) => setFilter({ ...filter, tag: e.target.value })}
                >
                  <option value="">All Tags</option>
                  {allTags.map(tag => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Clients Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => (
              <div
                key={client._id}
                className="card hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => fetchClientDetails(client._id)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                      <FiUsers className="text-black" size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold">{client.customerId?.name || 'Unknown'}</h3>
                      <p className="text-sm text-gray-600">{client.customerId?.email}</p>
                    </div>
                  </div>
                  <span className={`badge badge-${
                    client.status === 'vip' ? 'warning' :
                    client.status === 'active' ? 'success' :
                    'danger'
                  }`}>
                    {client.status}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Orders:</span>
                    <span className="font-medium">{client.totalOrders || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Spent:</span>
                    <span className="font-medium text-black">${client.totalSpent?.toFixed(2) || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Avg Order:</span>
                    <span className="font-medium">${client.averageOrderValue?.toFixed(2) || 0}</span>
                  </div>
                </div>

                {client.tags && client.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {client.tags.slice(0, 3).map((tag, idx) => (
                      <span key={idx} className="badge badge-info text-xs">{tag}</span>
                    ))}
                    {client.tags.length > 3 && (
                      <span className="badge badge-info text-xs">+{client.tags.length - 3}</span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-3 border-t">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClient(client);
                      setTags(client.tags || []);
                      setShowTagsModal(true);
                    }}
                    className="btn-secondary btn-sm flex-1 flex items-center justify-center gap-1"
                  >
                    <FiTag size={14} />
                    Tags
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClient(client);
                      setShowNoteModal(true);
                    }}
                    className="btn-secondary btn-sm flex-1 flex items-center justify-center gap-1"
                  >
                    <FiPlus size={14} />
                    Note
                  </button>
                </div>
              </div>
            ))}
          </div>

          {clients.length === 0 && (
            <div className="card text-center py-12">
              <FiUsers className="text-4xl text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No clients found</p>
            </div>
          )}

          {/* Client Detail Modal */}
          {selectedClient && !showNoteModal && !showTagsModal && (
            <div
              className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
              onClick={() => setSelectedClient(null)}
            >
              <div
                className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">{selectedClient.customerId?.name}</h2>
                  <button
                    onClick={() => setSelectedClient(null)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ×
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  {/* Client Info */}
                  <div>
                    <h3 className="font-semibold mb-3">Contact Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <FiMail className="text-gray-400" />
                        <span>{selectedClient.customerId?.email}</span>
                      </div>
                      {selectedClient.customerId?.phone && (
                        <div className="flex items-center gap-2">
                          <FiPhone className="text-gray-400" />
                          <span>{selectedClient.customerId.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white border-2 border-black p-4 rounded-lg text-center">
                      <p className="text-sm text-gray-600">Total Orders</p>
                      <p className="text-2xl font-bold text-black">{selectedClient.totalOrders || 0}</p>
                    </div>
                    <div className="bg-white border-2 border-black p-4 rounded-lg text-center">
                      <p className="text-sm text-gray-600">Total Spent</p>
                      <p className="text-2xl font-bold text-black">${selectedClient.totalSpent?.toFixed(2) || 0}</p>
                    </div>
                    <div className="bg-white border-2 border-black p-4 rounded-lg text-center">
                      <p className="text-sm text-gray-600">Avg Order</p>
                      <p className="text-2xl font-bold text-black">${selectedClient.averageOrderValue?.toFixed(2) || 0}</p>
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">Tags</h3>
                      <button
                        onClick={() => {
                          setTags(selectedClient.tags || []);
                          setShowTagsModal(true);
                        }}
                        className="btn-secondary btn-sm"
                      >
                        <FiEdit size={14} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedClient.tags && selectedClient.tags.length > 0 ? (
                        selectedClient.tags.map((tag, idx) => (
                          <span key={idx} className="badge badge-info">{tag}</span>
                        ))
                      ) : (
                        <p className="text-gray-500 text-sm">No tags</p>
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">Notes</h3>
                      <button
                        onClick={() => setShowNoteModal(true)}
                        className="btn-primary btn-sm flex items-center gap-1"
                      >
                        <FiPlus size={14} />
                        Add Note
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {selectedClient.notes && selectedClient.notes.length > 0 ? (
                        selectedClient.notes
                          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                          .map((note, idx) => (
                            <div key={idx} className="bg-white p-3 rounded">
                              <p className="text-sm">{note.note}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(note.createdAt).toLocaleDateString()} by {note.createdBy?.name || 'You'}
                              </p>
                            </div>
                          ))
                      ) : (
                        <p className="text-gray-500 text-sm">No notes yet</p>
                      )}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <h3 className="font-semibold mb-3">Status</h3>
                    <select
                      className="input-field"
                      value={selectedClient.status}
                      onChange={(e) => handleStatusChange(selectedClient._id, e.target.value)}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="vip">VIP</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Add Note Modal */}
          {showNoteModal && selectedClient && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-4 border-b">
                  <h2 className="text-xl font-semibold">Add Note</h2>
                </div>
                <div className="p-4">
                  <textarea
                    className="input-field w-full"
                    rows="4"
                    placeholder="Enter note..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                  />
                </div>
                <div className="p-4 border-t flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowNoteModal(false);
                      setNewNote('');
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button onClick={handleAddNote} className="btn-primary">
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tags Modal */}
          {showTagsModal && selectedClient && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-4 border-b">
                  <h2 className="text-xl font-semibold">Edit Tags</h2>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-2 mb-4">
                    {tags.map((tag, idx) => (
                      <span key={idx} className="badge badge-info flex items-center gap-1">
                        {tag}
                        <button
                          onClick={() => setTags(tags.filter((_, i) => i !== idx))}
                          className="ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Add tag..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        setTags([...tags, e.target.value.trim()]);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
                <div className="p-4 border-t flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowTagsModal(false);
                      setTags([]);
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button onClick={handleUpdateTags} className="btn-primary">
                    Save Tags
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Clients;

