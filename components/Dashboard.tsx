'use client';

import React, { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import AdminRegistration from './AdminRegistration';
import PrayerCategoriesManager from './PrayerCategoriesManager';
import PrayersManager from './PrayersManager';
import VersesManager from './VersesManager';
import UsersManager from './UsersManager';
import DashboardStats from './DashboardStats';
import BackupManager from './BackupManager';

type TabType = 'overview' | 'categories' | 'prayers' | 'verses' | 'users' | 'backup';

const Dashboard: React.FC = () => {
  const [user, loading] = useAuthState(auth);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (user) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          setIsAdmin(adminDoc.exists());
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setCheckingAdmin(false);
    };

    if (!loading) {
      checkAdminStatus();
    }
  }, [user, loading]);

  const handleAdminRegistered = () => {
    setIsAdmin(true);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading || checkingAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <AdminRegistration onAdminRegistered={handleAdminRegistered} />;
  }

  const tabs = [
    { id: 'overview', name: 'Overview' },
    { id: 'categories', name: 'Prayer Categories' },
    { id: 'prayers', name: 'Prayers' },
    { id: 'verses', name: 'Verses' },
    { id: 'users', name: 'Users' },
    { id: 'backup', name: 'Backup' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <DashboardStats />;
      case 'categories':
        return <PrayerCategoriesManager />;
      case 'prayers':
        return <PrayersManager />;
      case 'verses':
        return <VersesManager />;
      case 'users':
        return <UsersManager />;
      case 'backup':
        return <BackupManager />;
      default:
        return <DashboardStats />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-black shadow-lg border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-xl flex items-center justify-center mr-4 shadow-lg">
                <span className="text-black font-bold text-lg">iP</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  iPrayUST CMS
                </h1>
                <p className="text-xs text-gray-400">Content Management System</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-6">
              <div className="text-sm text-gray-300">
                <span className="text-gray-500">Welcome,</span>
                <span className="text-white font-medium ml-1">{user.email}</span>
              </div>
              <button
                onClick={handleSignOut}
                className="bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-700 hover:to-gray-800 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 border border-gray-600 shadow-lg hover:shadow-xl"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* Sidebar */}
          <div className="lg:w-72 flex-shrink-0">
            <nav className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Navigation</h2>
              <div className="space-y-3">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as TabType)}
                    className={`w-full flex items-center px-6 py-4 text-left rounded-xl transition-all duration-200 ${
                      activeTab === tab.id
                        ? 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-black shadow-lg transform scale-105'
                        : 'text-gray-700 hover:bg-gradient-to-r hover:from-yellow-50 hover:to-yellow-100 hover:text-black hover:shadow-md'
                    }`}
                  >
                    <span className="font-medium">{tab.name}</span>
                  </button>
                ))}
              </div>
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              {renderContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;