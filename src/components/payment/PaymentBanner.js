import React, { useEffect, useState } from 'react';
import { FiAlertCircle } from 'react-icons/fi';
import axios from 'axios';

const PaymentBanner = () => {
  const [isFakePayment, setIsFakePayment] = useState(false);
  const [show, setShow] = useState(true);

  useEffect(() => {
    checkPaymentMode();
  }, []);

  const checkPaymentMode = async () => {
    try {
      // Use direct axios call without interceptors for public endpoint
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await axios.get(`${API_URL}/payments/mode`, {
        headers: {
          'Content-Type': 'application/json'
          // Explicitly no Authorization header
        }
      });
      setIsFakePayment(response.data.isFakePayment);
    } catch (error) {
      // Silently fail - this is not critical
      // Default to showing banner if we can't check (assumes fake mode)
      setIsFakePayment(true);
    }
  };

  if (!isFakePayment || !show) return null;

  return (
    <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-3">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <FiAlertCircle className="text-black" size={20} />
          <div>
            <p className="text-sm font-semibold text-yellow-800">
              ⚠️ Fake Payment Mode Enabled
            </p>
            <p className="text-xs text-yellow-700">
              This application is using fake payments for educational purposes only. No real money will be charged.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShow(false)}
          className="text-black hover:text-yellow-800 text-xl font-bold"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default PaymentBanner;

