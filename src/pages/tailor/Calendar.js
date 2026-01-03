import React, { useState, useEffect } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { FiCalendar, FiClock, FiUser, FiPlus, FiEdit, FiX, FiMapPin } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Calendar = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState('month'); // 'month', 'week', 'day'
  const [showModal, setShowModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [formData, setFormData] = useState({
    customerId: '',
    serviceId: '',
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    location: 'shop',
    address: {}
  });

  useEffect(() => {
    fetchAppointments();
  }, [selectedDate]);

  const fetchAppointments = async () => {
    try {
      const startDate = new Date(selectedDate);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);

      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 1);

      const response = await api.get('/tailors/appointments', {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        }
      });
      setAppointments(response.data.appointments || []);
    } catch (error) {
      console.error('Failed to fetch appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedAppointment(null);
    setFormData({
      customerId: '',
      serviceId: '',
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      location: 'shop',
      address: {}
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedAppointment) {
        await api.put(`/tailors/appointments/${selectedAppointment._id}`, formData);
        toast.success('Appointment updated');
      } else {
        await api.post('/tailors/appointments', formData);
        toast.success('Appointment created');
      }
      setShowModal(false);
      fetchAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save appointment');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      await api.delete(`/tailors/appointments/${id}`);
      toast.success('Appointment cancelled');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to cancel appointment');
    }
  };

  const getAppointmentsForDate = (date) => {
    const dateStr = date.toISOString().slice(0, 10);
    return appointments.filter(apt => {
      const aptDate = new Date(apt.startTime).toISOString().slice(0, 10);
      return aptDate === dateStr;
    });
  };

  const getDaysInMonth = () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const days = getDaysInMonth();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const navigateMonth = (direction) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setSelectedDate(newDate);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FiCalendar />
              Calendar & Appointments
            </h1>
            <button onClick={handleCreate} className="btn-primary flex items-center gap-2">
              <FiPlus />
              New Appointment
            </button>
          </div>

          {/* Calendar Navigation */}
          <div className="card mb-6">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => navigateMonth(-1)}
                className="btn-secondary"
              >
                ← Previous
              </button>
              <h2 className="text-xl font-semibold">
                {monthNames[selectedDate.getMonth()]} {selectedDate.getFullYear()}
              </h2>
              <button
                onClick={() => navigateMonth(1)}
                className="btn-secondary"
              >
                Next →
              </button>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {dayNames.map(day => (
                <div key={day} className="p-2 text-center font-medium text-gray-600 text-sm">
                  {day}
                </div>
              ))}
              
              {days.map((date, idx) => {
                if (!date) {
                  return <div key={`empty-${idx}`} className="aspect-square"></div>;
                }

                const dayAppointments = getAppointmentsForDate(date);
                const isToday = date.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={date.toISOString()}
                    className={`aspect-square border border-gray-200 p-2 ${
                      isToday ? 'bg-blue-50 border-blue-300' : ''
                    }`}
                  >
                    <div className={`text-sm font-medium mb-1 ${
                      isToday ? 'text-black' : 'text-gray-700'
                    }`}>
                      {date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map(apt => (
                        <div
                          key={apt._id}
                          className={`text-xs p-1 rounded truncate cursor-pointer ${
                            apt.status === 'completed' ? 'bg-green-100 text-green-800' :
                            apt.status === 'cancelled' ? 'bg-gray-100 text-gray-600' :
                            apt.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}
                          onClick={() => {
                            setSelectedAppointment(apt);
                            setFormData({
                              customerId: apt.customerId?._id || '',
                              serviceId: apt.serviceId?._id || '',
                              title: apt.title,
                              description: apt.description || '',
                              startTime: new Date(apt.startTime).toISOString().slice(0, 16),
                              endTime: new Date(apt.endTime).toISOString().slice(0, 16),
                              location: apt.location || 'shop',
                              address: apt.address || {}
                            });
                            setShowModal(true);
                          }}
                          title={apt.title}
                        >
                          {new Date(apt.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} {apt.title}
                        </div>
                      ))}
                      {dayAppointments.length > 3 && (
                        <div className="text-xs text-gray-500">
                          +{dayAppointments.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Upcoming Appointments List */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Upcoming Appointments</h2>
            {appointments.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No appointments scheduled</p>
            ) : (
              <div className="space-y-3">
                {appointments
                  .filter(apt => new Date(apt.startTime) >= new Date())
                  .slice(0, 10)
                  .map(apt => (
                    <div
                      key={apt._id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-white"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <div className="text-sm font-medium">
                            {new Date(apt.startTime).toLocaleDateString('en-US', { month: 'short' })}
                          </div>
                          <div className="text-xl font-bold">
                            {new Date(apt.startTime).getDate()}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <FiClock className="text-gray-400" />
                            <span className="font-medium">
                              {new Date(apt.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - 
                              {new Date(apt.endTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                            </span>
                          </div>
                          <h3 className="font-semibold mt-1">{apt.title}</h3>
                          {apt.customerId && (
                            <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                              <FiUser size={14} />
                              {apt.customerId.name}
                            </div>
                          )}
                          {apt.location && (
                            <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                              <FiMapPin size={14} />
                              {apt.location}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`badge badge-${
                          apt.status === 'completed' ? 'success' :
                          apt.status === 'cancelled' ? 'danger' :
                          apt.status === 'confirmed' ? 'info' :
                          'warning'
                        }`}>
                          {apt.status}
                        </span>
                        <button
                          onClick={() => {
                            setSelectedAppointment(apt);
                            setFormData({
                              customerId: apt.customerId?._id || '',
                              serviceId: apt.serviceId?._id || '',
                              title: apt.title,
                              description: apt.description || '',
                              startTime: new Date(apt.startTime).toISOString().slice(0, 16),
                              endTime: new Date(apt.endTime).toISOString().slice(0, 16),
                              location: apt.location || 'shop',
                              address: apt.address || {}
                            });
                            setShowModal(true);
                          }}
                          className="btn-secondary btn-sm"
                        >
                          <FiEdit />
                        </button>
                        <button
                          onClick={() => handleDelete(apt._id)}
                          className="btn-danger btn-sm"
                        >
                          <FiX />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Appointment Modal */}
          {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">
                    {selectedAppointment ? 'Edit Appointment' : 'New Appointment'}
                  </h2>
                  <button
                    onClick={() => setShowModal(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <FiX size={24} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title</label>
                    <input
                      type="text"
                      required
                      className="input-field"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Start Time</label>
                      <input
                        type="datetime-local"
                        required
                        className="input-field"
                        value={formData.startTime}
                        onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">End Time</label>
                      <input
                        type="datetime-local"
                        required
                        className="input-field"
                        value={formData.endTime}
                        onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <textarea
                      className="input-field"
                      rows="3"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Location</label>
                    <select
                      className="input-field"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    >
                      <option value="shop">Shop</option>
                      <option value="customer-home">Customer Home</option>
                      <option value="online">Online</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      {selectedAppointment ? 'Update' : 'Create'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Calendar;

