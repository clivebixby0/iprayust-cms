'use client';

import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy, query, setDoc } from 'firebase/firestore';
import { Prayer, PrayerCategory } from '../types';
import { generatePrayerDocumentId, validateFirebaseDocumentId } from '../utils/documentUtils';

const PrayersManager: React.FC = () => {
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [categories, setCategories] = useState<PrayerCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPrayer, setEditingPrayer] = useState<Prayer | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: '',
    description: '',
    isSuggested: false,
    order: 1,
    id: '',
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSuggested, setFilterSuggested] = useState('');

  useEffect(() => {
    fetchPrayers();
    fetchCategories();
  }, []);

  const fetchPrayers = async () => {
    try {
      const q = query(collection(db, 'prayers'), orderBy('order', 'asc'));
      const snapshot = await getDocs(q);
      const prayersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Prayer[];
      setPrayers(prayersData);
    } catch (error) {
      console.error('Error fetching prayers:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'prayerCategories'));
      const categoriesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PrayerCategory[];
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const prayerData = {
        ...formData,
        updatedAt: new Date().toISOString(),
        tags: '[]', // Default empty tags
        subcategory: null, // Default subcategory
      };

      if (editingPrayer) {
        await updateDoc(doc(db, 'prayers', editingPrayer.id), prayerData);
      } else {
        let documentId;
        
        if (formData.id.trim()) {
          // Use custom document ID if provided
          const validation = validateFirebaseDocumentId(formData.id.trim());
          if (!validation.valid) {
            throw new Error(`Invalid document ID: ${validation.error}`);
          }
          documentId = formData.id.trim();
        } else {
          // Generate ID from title and category
          const category = categories.find(cat => cat.id === formData.category);
          const categoryTitle = category ? category.title : '';
          documentId = generatePrayerDocumentId(formData.title, categoryTitle);
          
          // Validate the generated ID
          const validation = validateFirebaseDocumentId(documentId);
          if (!validation.valid) {
            throw new Error(`Invalid document ID: ${validation.error}`);
          }
        }
        
        await setDoc(doc(db, 'prayers', documentId), {
          ...prayerData,
          createdAt: new Date().toISOString(),
        });
      }

      await fetchPrayers();
      resetForm();
    } catch (error) {
      console.error('Error saving prayer:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (prayer: Prayer) => {
    setEditingPrayer(prayer);
    setFormData({
        title: prayer.title,
        content: prayer.content,
        category: prayer.category,
        description: prayer.description || '',
        isSuggested: prayer.isSuggested || false,
        order: prayer.order || 1,
        id: prayer.id, // Show current document ID when editing
      });
    setShowForm(true);
  };

  const handleDelete = async (prayerId: string) => {
    if (!confirm('Are you sure you want to delete this prayer?')) return;

    try {
      await deleteDoc(doc(db, 'prayers', prayerId));
      await fetchPrayers();
    } catch (error) {
      console.error('Error deleting prayer:', error);
    }
  };

  const toggleSuggested = async (prayer: Prayer) => {
    try {
      await updateDoc(doc(db, 'prayers', prayer.id), {
        isSuggested: !prayer.isSuggested,
        updatedAt: new Date().toISOString(),
      });
      await fetchPrayers();
    } catch (error) {
      console.error('Error updating prayer:', error);
    }
  };

  const resetForm = () => {
    setFormData({ title: '', content: '', category: '', description: '', isSuggested: false, order: 1, id: '' });
    setEditingPrayer(null);
    setShowForm(false);
  };

  const filteredPrayers = prayers.filter(prayer => {
    const matchesSearch = prayer.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         prayer.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !filterCategory || prayer.category === filterCategory;
    const matchesSuggested = !filterSuggested || 
                            (filterSuggested === 'suggested' && prayer.isSuggested) ||
                            (filterSuggested === 'not-suggested' && !prayer.isSuggested);
    
    return matchesSearch && matchesCategory && matchesSuggested;
  });

  if (loading && prayers.length === 0) {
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
          <h2 className="text-2xl font-bold text-gray-900">Prayers Management</h2>
          <p className="text-gray-600">Manage prayers, their categories, and suggested status</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-lg font-medium transition-colors"
        >
          Add Prayer
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search prayers..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Suggested Status</label>
            <select
              value={filterSuggested}
              onChange={(e) => setFilterSuggested(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Prayers</option>
              <option value="suggested">Suggested Only</option>
              <option value="not-suggested">Not Suggested</option>
            </select>
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingPrayer ? 'Edit Prayer' : 'Add New Prayer'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID</label>
                <input
                  type="text"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Leave empty to auto-generate from title"
                  disabled={!!editingPrayer}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {editingPrayer ? 'ID cannot be changed when editing' : 'This will be used as the prayer ID in the app. If left empty, it will be auto-generated from the title.'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={8}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Order</label>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    min="1"
                    required
                  />
                </div>
                <div className="flex items-center">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isSuggested}
                      onChange={(e) => setFormData({ ...formData, isSuggested: e.target.checked })}
                      className="w-4 h-4 text-yellow-400 border-gray-300 rounded focus:ring-yellow-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Mark as Suggested</span>
                  </label>
                </div>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-yellow-400 hover:bg-yellow-500 text-black py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {loading ? 'Saving...' : (editingPrayer ? 'Update' : 'Create')}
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

      {/* Prayers List */}
      <div className="space-y-4">
        {filteredPrayers.map((prayer) => {
          const category = categories.find(cat => cat.id === prayer.category);
          return (
            <div key={prayer.id} className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="font-semibold text-gray-900">{prayer.title}</h3>
                    {prayer.isSuggested && (
                      <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-medium">
                        Suggested
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{prayer.description}</p>
                  <p className="text-xs text-gray-500 mb-2">
                    Category: {category?.title || 'Unknown'} | Order: {prayer.order}
                  </p>
                  <p className="text-sm text-gray-700 line-clamp-3">
                    {prayer.content.substring(0, 200)}...
                  </p>
                </div>
                <div className="flex flex-col space-y-2 ml-4">
                  <button
                    onClick={() => toggleSuggested(prayer)}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      prayer.isSuggested
                        ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800'
                        : 'bg-gray-100 hover:bg-gray-200 text-black'
                    }`}
                  >
                    {prayer.isSuggested ? 'Remove Suggestion' : 'Mark as Suggested'}
                  </button>
                  <button
                    onClick={() => handleEdit(prayer)}
                    className="bg-yellow-100 hover:bg-yellow-200 text-black px-3 py-1 rounded text-xs font-medium transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(prayer.id)}
                    className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-1 rounded text-xs font-medium transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredPrayers.length === 0 && !loading && (
        <div className="text-center py-16">
          <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6">
            <span className="text-gray-400 text-2xl font-bold">P</span>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">
            {searchTerm || filterCategory || filterSuggested ? 'No prayers match your filters' : 'No prayers yet'}
          </h3>
          <p className="text-gray-600 mb-8">
            {searchTerm || filterCategory || filterSuggested 
              ? 'Try adjusting your search criteria.'
              : 'Create your first prayer to get started.'}
          </p>
          {!searchTerm && !filterCategory && !filterSuggested && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-yellow-400 hover:bg-yellow-500 text-black px-6 py-3 rounded-lg font-medium transition-colors"
            >
              Add First Prayer
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default PrayersManager;