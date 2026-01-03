import React, { useState } from 'react';
import { FiCreditCard, FiCheck, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

const FakePaymentModal = ({ isOpen, onClose, amount, onConfirm, paymentType }) => {
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setProcessing(true);

    // Simulate payment processing
    setTimeout(() => {
      setProcessing(false);
      toast.success('Payment processed successfully! (Fake payment for educational purposes)');
      onConfirm();
      onClose();
    }, 2000);
  };

  // Format card number (for visual purposes only)
  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
        {/* Warning Banner */}
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded">
          <div className="flex items-center">
            <FiAlertCircle className="text-yellow-400 mr-2" size={20} />
            <div>
              <p className="text-sm font-semibold text-yellow-800">Educational Purpose Only</p>
              <p className="text-xs text-yellow-700 mt-1">
                This is a fake payment system. No real money will be charged.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Payment Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="mb-6">
          <div className="bg-primary-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-600 mb-1">Payment Type</p>
            <p className="text-lg font-semibold text-black capitalize">{paymentType}</p>
            <p className="text-2xl font-bold text-primary-900 mt-2">${amount.toFixed(2)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Card Number
            </label>
            <div className="relative">
              <FiCreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="1234 5678 9012 3456"
                maxLength="19"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                className="input-field pl-10"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cardholder Name
            </label>
            <input
              type="text"
              placeholder="John Doe"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiry Date
              </label>
              <input
                type="text"
                placeholder="MM/YY"
                maxLength="5"
                value={expiry}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, '');
                  if (v.length >= 2) {
                    setExpiry(v.substring(0, 2) + '/' + v.substring(2, 4));
                  } else {
                    setExpiry(v);
                  }
                }}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                CVV
              </label>
              <input
                type="text"
                placeholder="123"
                maxLength="4"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="pt-4 space-y-3">
            <button
              type="submit"
              disabled={processing}
              className="w-full btn-primary flex items-center justify-center space-x-2"
            >
              {processing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <FiCheck />
                  <span>Pay ${amount.toFixed(2)}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full btn-secondary"
            >
              Cancel
            </button>
          </div>

          <p className="text-xs text-center text-gray-500 mt-4">
            💡 For testing, use any card details. This is a fake payment system.
          </p>
        </form>
      </div>
    </div>
  );
};

export default FakePaymentModal;


