import React from 'react';
import Header from '../../components/common/Header';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../contexts/AuthContext';

const AdminAnalytics = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex flex-grow">
        <Sidebar user={user} />
        <main className="flex-grow ml-64 p-8">
          <h1 className="text-3xl font-bold mb-6">Analytics & Reports</h1>
          <div className="card">
            <p className="text-center py-12 text-gray-500">Analytics dashboard will be displayed here</p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminAnalytics;


