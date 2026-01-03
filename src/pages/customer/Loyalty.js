import React, { useState, useEffect } from 'react';
import api from '../../config/axios';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { FiStar, FiGift, FiTrendingUp, FiAward } from 'react-icons/fi';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const Loyalty = () => {
  const { user } = useAuth();
  const [loyalty, setLoyalty] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [redeemPoints, setRedeemPoints] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    fetchLoyalty();
  }, []);

  const fetchLoyalty = async () => {
    try {
      const [loyaltyRes, historyRes] = await Promise.all([
        api.get('/customers/loyalty'),
        api.get('/customers/loyalty/history')
      ]);
      
      setLoyalty(loyaltyRes.data.loyalty);
      setHistory(historyRes.data.history || []);
    } catch (error) {
      console.error('Failed to fetch loyalty:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRedeem = async () => {
    const points = parseInt(redeemPoints);
    if (!points || points <= 0) {
      return;
    }

    setRedeeming(true);
    try {
      await api.post('/customers/loyalty/redeem', {
        points,
        description: 'Points redeemed for discount'
      });
      setRedeemPoints('');
      fetchLoyalty();
      alert(`Successfully redeemed ${points} points!`);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to redeem points');
    } finally {
      setRedeeming(false);
    }
  };

  const getTierColor = (tier) => {
    switch (tier) {
      case 'platinum': return 'bg-gray-900';
      case 'gold': return 'bg-black';
      case 'silver': return 'bg-gray-500';
      default: return 'bg-gray-600';
    }
  };

  const getTierName = (tier) => {
    return tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : 'Bronze';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
      </div>
    );
  }

  // Prepare chart data
  const chartData = history
    .filter(h => h.type === 'earned')
    .slice(0, 10)
    .reverse()
    .map((h, idx) => ({
      name: `Earn ${idx + 1}`,
      points: h.points
    }));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Loyalty & Rewards</h1>

          {/* Tier Card */}
          <div className="card mb-6 bg-black text-white border-2 border-black">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <FiAward size={24} />
                  <span className="text-2xl font-bold">{getTierName(loyalty?.tier)} Member</span>
                </div>
                <p className="text-gray-200">
                  {loyalty?.nextTierPoints 
                    ? `${loyalty.nextTierPoints - (loyalty.points || 0)} points until next tier`
                    : 'You\'ve reached the highest tier!'}
                </p>
              </div>
              <div className={`w-16 h-16 rounded-full ${getTierColor(loyalty?.tier)} flex items-center justify-center text-3xl font-bold`}>
                {loyalty?.tier === 'platinum' ? '👑' : loyalty?.tier === 'gold' ? '🥇' : loyalty?.tier === 'silver' ? '🥈' : '🥉'}
              </div>
            </div>
          </div>

          {/* Points Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Current Points</p>
                  <p className="text-3xl font-bold mt-2 text-black">{loyalty?.points || 0}</p>
                </div>
                <FiGift className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Spent</p>
                  <p className="text-3xl font-bold mt-2 text-black">${loyalty?.totalSpent?.toLocaleString() || 0}</p>
                </div>
                <FiTrendingUp className="text-4xl text-black" />
              </div>
            </div>
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Orders</p>
                  <p className="text-3xl font-bold mt-2 text-black">{loyalty?.totalOrders || 0}</p>
                </div>
                <FiStar className="text-4xl text-black" />
              </div>
            </div>
          </div>

          {/* Redeem Points */}
          <div className="card mb-6">
            <h2 className="text-xl font-semibold mb-4">Redeem Points</h2>
            <div className="flex items-center gap-4">
              <input
                type="number"
                className="input-field max-w-xs"
                placeholder="Enter points to redeem"
                value={redeemPoints}
                onChange={(e) => setRedeemPoints(e.target.value)}
                min="1"
                max={loyalty?.points || 0}
              />
              <button
                onClick={handleRedeem}
                disabled={redeeming || !redeemPoints || parseInt(redeemPoints) > (loyalty?.points || 0)}
                className="btn-primary"
              >
                {redeeming ? 'Redeeming...' : 'Redeem'}
              </button>
              <p className="text-sm text-gray-600">
                100 points = $1 discount (up to 50% off)
              </p>
            </div>
          </div>

          {/* Points History Chart */}
          {chartData.length > 0 && (
            <div className="card mb-6">
              <h2 className="text-xl font-semibold mb-4">Points Earned (Recent)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="points" fill="#000000" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Points History Table */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Points History</h2>
            {history.length === 0 ? (
              <p className="text-center py-8 text-gray-500">No points history yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-white">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Points</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expires</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {history.map((entry, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 text-sm">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium ${
                          entry.points > 0 ? 'text-black' : 'text-black'
                        }`}>
                          {entry.points > 0 ? '+' : ''}{entry.points}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge badge-${
                            entry.type === 'earned' ? 'success' :
                            entry.type === 'redeemed' ? 'warning' :
                            'danger'
                          }`}>
                            {entry.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">{entry.description || 'N/A'}</td>
                        <td className="px-4 py-3 text-sm">
                          {entry.expiresAt ? new Date(entry.expiresAt).toLocaleDateString() : 'Never'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Loyalty;

