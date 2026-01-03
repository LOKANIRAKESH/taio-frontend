import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../config/axios';
import Header from '../../components/common/Header';

const Register = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: searchParams.get('role') || 'customer',
    businessName: '',
    description: '',
    specialties: [],
    referralCode: searchParams.get('ref') || ''
  });
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const specialtiesOptions = ['Menswear', 'Womenswear', 'Formal', 'Casual', 'Traditional', 'Alterations'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (!formData.role || (formData.role !== 'customer' && formData.role !== 'tailor')) {
      setError('Please select a role (Customer or Tailor)');
      setLoading(false);
      return;
    }

    if (formData.role === 'tailor' && !formData.businessName) {
      setError('Business name is required for tailors');
      setLoading(false);
      return;
    }

    try {
      // Prepare data for API
      const registrationData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        phone: formData.phone || undefined
      };

      // Add tailor-specific fields
      if (formData.role === 'tailor') {
        registrationData.businessName = formData.businessName;
        registrationData.description = formData.description || '';
        registrationData.specialties = formData.specialties || [];
      }

      const result = await register(registrationData);
      
      if (result.success) {
        // Apply referral code if provided
        if (formData.referralCode && result.user.role === 'customer') {
          try {
            await api.post('/customers/referral/apply', {
              referralCode: formData.referralCode,
              userId: result.user.id
            });
          } catch (refError) {
            console.error('Failed to apply referral code:', refError);
            // Don't fail registration if referral fails
          }
        }

        const dashboardPath = result.user.role === 'customer' ? '/customer/dashboard' :
                             result.user.role === 'tailor' ? '/tailor/dashboard' :
                             '/admin/dashboard';
        navigate(dashboardPath);
      } else {
        setError(result.error || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSpecialty = (specialty) => {
    setFormData({
      ...formData,
      specialties: formData.specialties.includes(specialty)
        ? formData.specialties.filter(s => s !== specialty)
        : [...formData.specialties, specialty]
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-grow py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="card">
            <h2 className="text-3xl font-bold text-center mb-6 text-black">Create Account</h2>
            {error && (
              <div className="bg-black border-2 border-black text-white px-4 py-3 rounded mb-4">
                <p className="text-sm">{error}</p>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, role: 'customer' })}
                  className={`py-2 px-4 rounded-lg border-2 ${
                    formData.role === 'customer' 
                      ? 'bg-black text-white border-black' 
                      : 'bg-white text-black border-black'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, role: 'tailor' })}
                  className={`py-2 px-4 rounded-lg border-2 ${
                    formData.role === 'tailor' 
                      ? 'bg-black text-white border-black' 
                      : 'bg-white text-black border-black'
                  }`}
                >
                  Tailor
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  className="input-field"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  className="input-field"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  className="input-field"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              {formData.role === 'customer' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Referral Code (Optional)
                  </label>
                  <input
                    type="text"
                    className="input-field uppercase"
                    placeholder="Enter referral code"
                    value={formData.referralCode}
                    onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })}
                    maxLength={20}
                  />
                  <p className="text-xs text-gray-500 mt-1">Get bonus points when you use a referral code!</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="input-field"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    className="input-field"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  />
                </div>
              </div>

              {formData.role === 'tailor' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Business Name
                    </label>
                    <input
                      type="text"
                      required
                      className="input-field"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                    />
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
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1 mb-2">
                      Specialties
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {specialtiesOptions.map((specialty) => (
                        <button
                          key={specialty}
                          type="button"
                          onClick={() => toggleSpecialty(specialty)}
                          className={`px-3 py-1 rounded-full text-sm ${
                            formData.specialties.includes(specialty)
                              ? 'bg-black text-white'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {specialty}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <button 
                type="submit" 
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing Up...
                  </span>
                ) : (
                  'Sign Up'
                )}
              </button>
            </form>
            <p className="mt-6 text-center text-sm text-gray-700">
              Already have an account?{' '}
              <Link to="/login" className="text-black hover:underline font-medium">
                Login
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;

