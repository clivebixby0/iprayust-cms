'use client';

import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { VerseOfTheDay } from '../types';

const VersesManager: React.FC = () => {
  const [verses, setVerses] = useState<VerseOfTheDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingVerse, setEditingVerse] = useState<VerseOfTheDay | null>(null);
  const [formData, setFormData] = useState({
    verse: '',
    reference: '',
    date: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD format
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    fetchVerses();
  }, []);

  const fetchVerses = async () => {
    try {
      const q = query(collection(db, 'versesOfTheDay'), orderBy('date', 'desc'));
      const snapshot = await getDocs(q);
      const versesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as VerseOfTheDay[];
      setVerses(versesData);
    } catch (error) {
      console.error('Error fetching verses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const verseData = {
        ...formData,
        updatedAt: new Date().toISOString(),
      };

      if (editingVerse) {
        await updateDoc(doc(db, 'versesOfTheDay', editingVerse.id), verseData);
      } else {
        await addDoc(collection(db, 'versesOfTheDay'), {
          ...verseData,
          createdAt: new Date().toISOString(),
        });
      }

      await fetchVerses();
      resetForm();
    } catch (error) {
      console.error('Error saving verse:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (verse: VerseOfTheDay) => {
    setEditingVerse(verse);
    setFormData({
      verse: verse.verse,
      reference: verse.reference,
      date: verse.date,
    });
    setShowForm(true);
  };

  const handleDelete = async (verseId: string) => {
    if (!confirm('Are you sure you want to delete this verse?')) return;

    try {
      await deleteDoc(doc(db, 'versesOfTheDay', verseId));
      await fetchVerses();
    } catch (error) {
      console.error('Error deleting verse:', error);
    }
  };

  const resetForm = () => {
    setFormData({ 
      verse: '', 
      reference: '', 
      date: new Date().toISOString().split('T')[0] 
    });
    setEditingVerse(null);
    setShowForm(false);
  };

  const filteredVerses = verses.filter(verse => {
    const matchesSearch = verse.verse.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         verse.reference.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !filterDate || verse.date === filterDate;
    
    return matchesSearch && matchesDate;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const isDateInPast = (dateString: string) => {
    const today = new Date().toISOString().split('T')[0];
    return dateString < today;
  };

  const isDateToday = (dateString: string) => {
    const today = new Date().toISOString().split('T')[0];
    return dateString === today;
  };

  if (loading && verses.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Verses of the Day</h2>
          <p className="text-gray-600">Manage daily scripture verses and inspirational content</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium transition-colors"
        >
          Add Verse
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search verses or references..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Date</label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingVerse ? 'Edit Verse' : 'Add New Verse'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Verse Text</label>
                <textarea
                  value={formData.verse}
                  onChange={(e) => setFormData({ ...formData, verse: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={4}
                  placeholder="Enter the verse text..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Reference</label>
                <input
                  type="text"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., John 3:16, Psalm 23:1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Select the date when this verse should be displayed
                </p>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {loading ? 'Saving...' : (editingVerse ? 'Update' : 'Create')}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verses List */}
      <div className="space-y-4">
        {filteredVerses.map((verse) => (
          <div key={verse.id} className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="font-semibold text-gray-900">{verse.reference}</h3>
                  <div className="flex space-x-2">
                    {isDateToday(verse.date) && (
                      <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">
                        Today
                      </span>
                    )}
                    {isDateInPast(verse.date) && !isDateToday(verse.date) && (
                      <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full font-medium">
                        Past
                      </span>
                    )}
                    {!isDateInPast(verse.date) && !isDateToday(verse.date) && (
                      <span className="bg-yellow-100 text-black text-xs px-2 py-1 rounded-full font-medium">
                        Upcoming
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  {formatDate(verse.date)}
                </p>
                <blockquote className="text-gray-700 italic border-l-4 border-yellow-200 pl-4">
                  "{verse.verse}"
                </blockquote>
              </div>
              <div className="flex flex-col space-y-2 ml-4">
                <button
                  onClick={() => handleEdit(verse)}
                  className="bg-yellow-100 hover:bg-yellow-200 text-black px-3 py-1 rounded text-xs font-medium transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(verse.id)}
                  className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-1 rounded text-xs font-medium transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredVerses.length === 0 && !loading && (
        <div className="text-center py-16">
          <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
            <span className="text-gray-400 text-2xl font-bold">V</span>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">
            {searchTerm || filterDate ? 'No verses match your filters' : 'No verses yet'}
          </h3>
          <p className="text-gray-500 mb-8">
            {searchTerm || filterDate 
              ? 'Try adjusting your search criteria.'
              : 'Create your first verse of the day to get started.'}
          </p>
          {!searchTerm && !filterDate && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-yellow-400 hover:bg-yellow-500 text-black px-6 py-3 rounded-lg font-medium transition-colors"
            >
              Add First Verse
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default VersesManager;