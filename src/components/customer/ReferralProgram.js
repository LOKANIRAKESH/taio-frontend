import React, { useState, useEffect } from 'react';
import api from '../../config/axios';
import { FiCopy, FiCheck, FiUsers, FiGift, FiShare2 } from 'react-icons/fi';
import toast from 'react-hot-toast';

const ReferralProgram = () => {
  const [referral, setReferral] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchReferral();
  }, []);

  const fetchReferral = async () => {
    try {
      const [referralRes, statsRes] = await Promise.all([
        api.get('/customers/referral'),
        api.get('/customers/referral/stats')
      ]);
      
      setReferral(referralRes.data.referral);
      setStats(statsRes.data.stats);
    } catch (error) {
      console.error('Failed to fetch referral:', error);
      toast.error('Failed to load referral information');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (referral?.code) {
      navigator.clipboard.writeText(referral.code);
      setCopied(true);
      toast.success('Referral code copied!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    const shareText = `Join Taio App using my referral code: ${referral?.code}\nGet 25 bonus points when you sign up!`;
    const shareUrl = `${window.location.origin}/register?ref=${referral?.code}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Taio App',
          text: shareText,
          url: shareUrl
        });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      toast.success('Referral link copied!');
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading...</div>;
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold mb-2">Referral Program</h2>
          <p className="text-gray-600">Invite friends and earn rewards!</p>
        </div>
        <FiUsers className="text-4xl text-black" />
      </div>

      {/* Referral Code */}
      <div className="bg-white border-2 border-black rounded-lg p-6 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Your Referral Code
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={referral?.code || ''}
            className="input-field flex-1 font-mono font-bold text-lg bg-white"
          />
          <button
            onClick={handleCopy}
            className="btn-secondary flex items-center gap-2"
          >
            {copied ? <FiCheck /> : <FiCopy />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={handleShare}
            className="btn-primary flex items-center gap-2"
          >
            <FiShare2 />
            Share
          </button>
        </div>
        <p className="text-sm text-gray-600 mt-2">
          Share this code with friends. You both get rewards!
        </p>
      </div>

      {/* Rewards Info */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white border-2 border-black p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <FiGift className="text-black" />
            <span className="font-semibold text-black">You Get</span>
          </div>
          <p className="text-2xl font-bold text-black">50 Points</p>
          <p className="text-sm text-gray-600">When friend completes first order</p>
        </div>
        <div className="bg-white border-2 border-black p-4 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <FiGift className="text-black" />
            <span className="font-semibold text-black">Friend Gets</span>
          </div>
          <p className="text-2xl font-bold text-black">25 Points</p>
          <p className="text-sm text-gray-600">Welcome bonus on signup</p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Your Referral Stats</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center p-4 bg-white rounded-lg">
              <p className="text-2xl font-bold text-black">{stats.total || 0}</p>
              <p className="text-sm text-gray-600">Total Referrals</p>
            </div>
            <div className="text-center p-4 bg-white rounded-lg">
              <p className="text-2xl font-bold text-black">{stats.completed || 0}</p>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
            <div className="text-center p-4 bg-white rounded-lg">
              <p className="text-2xl font-bold text-black">{stats.active || 0}</p>
              <p className="text-sm text-gray-600">Active</p>
            </div>
            <div className="text-center p-4 bg-white rounded-lg">
              <p className="text-2xl font-bold text-black">{stats.totalReward || 0}</p>
              <p className="text-sm text-gray-600">Total Rewards</p>
            </div>
          </div>

          {/* Referrals List */}
          {stats.referrals && stats.referrals.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium mb-3">Recent Referrals</h4>
              <div className="space-y-2">
                {stats.referrals.slice(0, 5).map((ref, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-lg">
                    <div>
                      <p className="font-medium">{ref.referredUser?.name || 'Pending'}</p>
                      <p className="text-sm text-gray-600">{ref.code}</p>
                    </div>
                    <span className={`badge badge-${
                      ref.status === 'completed' ? 'success' :
                      ref.status === 'active' ? 'warning' :
                      'info'
                    }`}>
                      {ref.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReferralProgram;

