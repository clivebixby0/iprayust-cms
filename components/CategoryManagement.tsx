'use client'

import { useState, useEffect } from 'react'
import { db } from '../lib/firebase'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, setDoc } from 'firebase/firestore'
import { PrayerCategory } from '../types'
import { generateCategoryDocumentId, validateFirebaseDocumentId } from '../utils/documentUtils'

// Popular Ionicons for prayer categories
const AVAILABLE_ICONS = [
  'heart', 'heart-outline', 'book', 'book-outline', 'cross', 'star', 'star-outline',
  'moon', 'moon-outline', 'sunny', 'sunny-outline', 'flower', 'flower-outline',
  'leaf', 'leaf-outline', 'water', 'water-outline', 'flame', 'flame-outline',
  'shield', 'shield-outline', 'home', 'home-outline', 'people', 'people-outline',
  'person', 'person-outline', 'family', 'hand-left', 'hand-right', 'hands',
  'rose', 'rose-outline', 'diamond', 'diamond-outline', 'gift', 'gift-outline',
  'ribbon', 'ribbon-outline', 'trophy', 'trophy-outline', 'medal', 'medal-outline',
  'crown', 'crown-outline', 'sparkles', 'sparkles-outline', 'flash', 'flash-outline',
  'thunderstorm', 'thunderstorm-outline', 'partly-sunny', 'partly-sunny-outline',
  'cloudy', 'cloudy-outline', 'rainy', 'rainy-outline', 'snow', 'snow-outline',
  'umbrella', 'umbrella-outline', 'earth', 'earth-outline', 'globe', 'globe-outline',
  'map', 'map-outline', 'compass', 'compass-outline', 'navigate', 'navigate-outline',
  'location', 'location-outline', 'pin', 'pin-outline', 'flag', 'flag-outline',
  'calendar', 'calendar-outline', 'time', 'time-outline', 'alarm', 'alarm-outline',
  'hourglass', 'hourglass-outline', 'stopwatch', 'stopwatch-outline', 'timer', 'timer-outline',
  'musical-note', 'musical-notes', 'musical-notes-outline', 'headset', 'headset-outline',
  'volume-high', 'volume-medium', 'volume-low', 'volume-mute', 'radio', 'radio-outline',
  'library', 'library-outline', 'journal', 'journal-outline', 'newspaper', 'newspaper-outline',
  'document', 'document-outline', 'documents', 'documents-outline', 'folder', 'folder-outline',
  'archive', 'archive-outline', 'bookmark', 'bookmark-outline', 'bookmarks', 'bookmarks-outline',
  'school', 'school-outline', 'library', 'library-outline', 'bulb', 'bulb-outline',
  'telescope', 'telescope-outline', 'eye', 'eye-outline', 'glasses', 'glasses-outline',
  'cafe', 'cafe-outline', 'restaurant', 'restaurant-outline', 'wine', 'wine-outline',
  'fitness', 'fitness-outline', 'walk', 'walk-outline', 'bicycle', 'bicycle-outline',
  'car', 'car-outline', 'boat', 'boat-outline', 'airplane', 'airplane-outline',
  'rocket', 'rocket-outline', 'balloon', 'balloon-outline', 'umbrella', 'umbrella-outline'
]

export default function CategoryManagement() {
  const [categories, setCategories] = useState<PrayerCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState<PrayerCategory | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    icon: '',
    order: 0,
    documentId: ''
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const q = query(collection(db, 'prayerCategories'), orderBy('order', 'asc'))
      const querySnapshot = await getDocs(q)
      const categoriesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PrayerCategory[]
      setCategories(categoriesData)
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const categoryData = {
        title: formData.title,
        description: formData.description,
        icon: formData.icon,
        order: formData.order || 0
      }

      if (editingCategory) {
        await updateDoc(doc(db, 'prayerCategories', editingCategory.id), categoryData)
      } else {
        // Use custom document ID if provided, otherwise generate from title
        const cleanId = formData.documentId.trim() || generateCategoryDocumentId(formData.title)
        
        // Validate the generated ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID: ${validation.error}`)
        }
        
        await setDoc(doc(db, 'prayerCategories', cleanId), categoryData)
      }

      resetForm()
      fetchCategories()
    } catch (error) {
      console.error('Error saving category:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (category: PrayerCategory) => {
    setEditingCategory(category)
    setFormData({
      title: category.title,
      description: category.description,
      icon: category.icon,
      order: category.order || 0,
      documentId: category.id // Show current document ID when editing
    })
    setShowForm(true)
  }

  const handleDelete = async (categoryId: string) => {
    if (confirm('Are you sure you want to delete this category? This may affect associated prayers.')) {
      try {
        await deleteDoc(doc(db, 'prayerCategories', categoryId))
        fetchCategories()
      } catch (error) {
        console.error('Error deleting category:', error)
      }
    }
  }

  const resetForm = () => {
    setFormData({ title: '', description: '', icon: '', order: 0, documentId: '' })
    setEditingCategory(null)
    setShowForm(false)
  }

  if (loading && categories.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mx-auto"></div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Category Management</h2>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          Add New Category
        </button>
      </div>

      {showForm && (
        <div className="mb-8 bg-gray-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium mb-4">
            {editingCategory ? 'Edit Category' : 'Add New Category'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Document ID (Folder Name)
                </label>
                <input
                  type="text"
                  value={formData.documentId}
                  onChange={(e) => setFormData({ ...formData, documentId: e.target.value })}
                  placeholder={editingCategory ? 'Current: ' + editingCategory.id : 'Leave empty to auto-generate from title'}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={!!editingCategory}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {editingCategory 
                    ? 'Document ID cannot be changed when editing'
                    : 'This will be the folder name in the app. Leave empty to auto-generate from title.'
                  }
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Icon *
                </label>
                <select
                  required
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select an icon...</option>
                  {AVAILABLE_ICONS.map((iconName) => (
                    <option key={iconName} value={iconName}>
                      {iconName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <textarea
                required
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Order
              </label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary px-6 py-2 disabled:opacity-50"
              >
                {loading ? 'Saving...' : editingCategory ? 'Update Category' : 'Add Category'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-6 py-2 rounded-md font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category) => (
          <div key={category.id} className="border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center">
              <div className="bg-yellow-400 text-black w-12 h-12 rounded-lg flex items-center justify-center text-xl font-bold mr-3">
                {category.icon === 'heart' ? 'H' :
                 category.icon === 'book' ? 'B' :
                 category.icon === 'cross' ? 'C' :
                 category.icon === 'pray' ? 'P' :
                 category.icon === 'church' ? 'Ch' : 
                 category.icon === 'morning' ? 'M' :
                 category.icon === 'evening' ? 'E' :
                 category.icon === 'rosary' ? 'R' :
                 category.icon === 'devotion' ? 'D' : 'C'}
              </div>
                <h3 className="text-lg font-medium text-gray-900">{category.title}</h3>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(category)}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-2 py-1 rounded text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(category.id)}
                  className="btn-danger px-2 py-1"
                >
                  Delete
                </button>
              </div>
            </div>
            <p className="text-gray-600 text-sm">{category.description}</p>
            <div className="mt-4 text-xs text-gray-500">
              Order: {category.order || 0}
            </div>
          </div>
        ))}
      </div>

      {categories.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          No categories found. Add your first category to get started.
        </div>
      )}
    </div>
  )
}