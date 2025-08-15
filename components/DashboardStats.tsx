'use client';

import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

interface StatsData {
  totalPrayers: number;
  totalCategories: number;
  totalVerses: number;
  totalUsers: number;
  suggestedPrayers: number;
}

const DashboardStats: React.FC = () => {
  const [stats, setStats] = useState<StatsData>({
    totalPrayers: 0,
    totalCategories: 0,
    totalVerses: 0,
    totalUsers: 0,
    suggestedPrayers: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch prayers
        const prayersSnapshot = await getDocs(collection(db, 'prayers'));
        const totalPrayers = prayersSnapshot.size;
        const suggestedPrayers = prayersSnapshot.docs.filter(
          doc => doc.data().isSuggested === true
        ).length;

        // Fetch categories
        const categoriesSnapshot = await getDocs(collection(db, 'prayerCategories'));
        const totalCategories = categoriesSnapshot.size;

        // Fetch verses
        const versesSnapshot = await getDocs(collection(db, 'versesOfTheDay'));
        const totalVerses = versesSnapshot.size;

        // Fetch users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const totalUsers = usersSnapshot.size;

        setStats({
          totalPrayers,
          totalCategories,
          totalVerses,
          totalUsers,
          suggestedPrayers,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Prayers',
      value: stats.totalPrayers,
      color: 'bg-yellow-400',
      bgColor: 'bg-yellow-50',
      textColor: 'text-black',
    },
    {
      title: 'Categories',
      value: stats.totalCategories,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
    },
    {
      title: 'Verses',
      value: stats.totalVerses,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
    },
    {
      title: 'Users',
      value: stats.totalUsers,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-700',
    },
    {
      title: 'Suggested Prayers',
      value: stats.suggestedPrayers,
      color: 'bg-yellow-500',
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-700',
    },
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-gray-200 h-32 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Dashboard Overview</h2>
        <p className="text-gray-600">Welcome to the iPrayUST Content Management System</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((card, index) => (
          <div key={index} className={`p-6 rounded-lg ${card.bgColor} border border-gray-200`}>
            <div className="text-center">
              <p className={`text-3xl font-bold ${card.textColor} mb-2`}>{card.value}</p>
              <p className="text-sm font-medium text-gray-600">{card.title}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full p-4 text-left bg-yellow-50 hover:bg-yellow-100 rounded-lg transition-colors border border-yellow-200">
              <span className="font-medium text-black">Add New Prayer</span>
            </button>
            <button className="w-full p-4 text-left bg-green-50 hover:bg-green-100 rounded-lg transition-colors border border-green-200">
              <span className="font-medium text-green-700">Manage Categories</span>
            </button>
            <button className="w-full p-4 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors border border-purple-200">
              <span className="font-medium text-purple-700">Add Verse</span>
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                <span className="text-sm font-medium text-green-700">Database Connected</span>
              </div>
              <span className="text-xs text-green-600">Active</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                <span className="text-sm font-medium text-green-700">Firebase Auth</span>
              </div>
              <span className="text-xs text-green-600">Active</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-yellow-400 rounded-full mr-3"></div>
                <span className="text-sm font-medium text-black">Last Backup</span>
              </div>
              <span className="text-xs text-gray-600">2 hours ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;