'use client'

import { useState, useEffect } from 'react'
import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, setDoc } from 'firebase/firestore';
import { Prayer, PrayerCategory } from '../types'
import { generatePrayerDocumentId, validateFirebaseDocumentId } from '../utils/documentUtils'

export default function PrayerManagement() {
  const [prayers, setPrayers] = useState<Prayer[]>([])
  const [categories, setCategories] = useState<PrayerCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingPrayer, setEditingPrayer] = useState<Prayer | null>(null)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: '',
    description: '',
    tags: '',
    order: 0,
    isSuggested: false,
    image: ''
  })
  

  useEffect(() => {
    fetchPrayers()
    fetchCategories()
  }, [])

  const fetchPrayers = async () => {
    try {
      const q = query(collection(db, 'prayers'), orderBy('order', 'asc'))
      const querySnapshot = await getDocs(q)
      const prayersData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Prayer[]
      setPrayers(prayersData)
    } catch (error) {
      console.error('Error fetching prayers:', error)
    } finally {
      setLoading(false)
    }
  }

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
    }
  }



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const prayerData: any = {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        order: formData.order || 0,
        isSuggested: formData.isSuggested,
        updatedAt: new Date().toISOString()
      }

      // Only add optional fields if they have values
      if (formData.description && formData.description.trim()) {
        prayerData.description = formData.description.trim()
      }
      
      if (formData.tags && formData.tags.trim()) {
        prayerData.tags = formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
      }

      if (formData.image && formData.image.trim()) {
        prayerData.image = formData.image.trim()
      }
      
      if (editingPrayer) {
        // Update existing prayer
        await updateDoc(doc(db, 'prayers', editingPrayer.id), prayerData)
        setSuccessMessage('Prayer updated successfully!')
      } else {
        // Create new prayer with clean document ID
        const categoryTitle = categories.find(cat => cat.id === formData.category)?.title || ''
        const cleanId = generatePrayerDocumentId(formData.title, categoryTitle)
        
        // Validate the generated ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID: ${validation.error}`)
        }
        
        await setDoc(doc(db, 'prayers', cleanId), {
          ...prayerData,
          createdAt: new Date().toISOString()
        })
        setSuccessMessage(`Prayer added successfully with ID: ${cleanId}`)
      }

      // Show success modal
      setShowSuccessModal(true)
      
      resetForm()
      fetchPrayers()
    } catch (error) {
      console.error('Error saving prayer:', error)
      setErrorMessage('Error saving prayer. Please try again.')
      setTimeout(() => setErrorMessage(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (prayer: Prayer) => {
    setEditingPrayer(prayer)
    setFormData({
      title: prayer.title,
      content: prayer.content,
      category: prayer.category,
      description: prayer.description || '',
      tags: prayer.tags?.join(', ') || '',
      order: prayer.order || 0,
      isSuggested: prayer.isSuggested || false,
      image: prayer.image || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (prayerId: string) => {
    if (confirm('Are you sure you want to delete this prayer?')) {
      try {
        await deleteDoc(doc(db, 'prayers', prayerId))
        fetchPrayers()
      } catch (error) {
        console.error('Error deleting prayer:', error)
      }
    }
  }

  const toggleSuggested = async (prayer: Prayer) => {
    try {
      await updateDoc(doc(db, 'prayers', prayer.id), {
        isSuggested: !prayer.isSuggested
      })
      fetchPrayers()
    } catch (error) {
      console.error('Error updating suggested status:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      category: '',
      description: '',
      tags: '',
      order: 0,
      isSuggested: false,
      image: ''
    })
    setEditingPrayer(null)
    setShowForm(false)
  }

  if (loading && prayers.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mx-auto"></div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Prayer Management</h2>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          Add New Prayer
        </button>
      </div>

      {/* Success Modal Overlay */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md mx-4 shadow-xl">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Success!</h3>
              <p className="text-sm text-gray-500 mb-6">{successMessage}</p>
              <button
                onClick={() => setShowSuccessModal(false)}
                className="w-full bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            {errorMessage}
          </div>
        </div>
      )}

      {showForm && (
        <div className="mb-8 bg-gray-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium mb-4">
            {editingPrayer ? 'Edit Prayer' : 'Add New Prayer'}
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
                  Category *
                </label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Content *
              </label>
              <textarea
                required
                rows={8}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., marian, traditional"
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
            </div>
            
            {/* Image URL Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Image URL
              </label>
              <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://example.com/image.jpg"
                />
                {formData.image && (
                  <div className="mt-2">
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-32 h-32 object-cover rounded-md border"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <div className="flex items-center">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isSuggested}
                    onChange={(e) => setFormData({ ...formData, isSuggested: e.target.checked })}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Mark as Suggested Prayer
                  </span>
                </label>
              </div>
            </div>
            
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary px-6 py-2 disabled:opacity-50"
              >
                {loading ? 'Saving...' : editingPrayer ? 'Update Prayer' : 'Add Prayer'}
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

      <div className="space-y-4">
        {prayers.map((prayer) => {
          const category = categories.find(cat => cat.id === prayer.category)
          return (
            <div key={prayer.id} className={`border rounded-lg p-4 ${
              prayer.isSuggested ? 'border-green-300 bg-green-50' : 'border-gray-200'
            }`}>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-medium text-gray-900">{prayer.title}</h3>
                    {prayer.isSuggested && (
                      <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full font-medium">
                        Suggested
                      </span>
                    )}
                  </div>
                  
                  <p className="text-sm text-gray-600 mt-1">
                    Category: {category?.title || prayer.category}
                  </p>
                  
                  {prayer.description && (
                    <p className="text-sm text-gray-600 mt-1">{prayer.description}</p>
                  )}
                  
                  {prayer.image && (
                    <div className="mt-2">
                      <img 
                        src={prayer.image} 
                        alt={prayer.title}
                        className="w-20 h-20 object-cover rounded"
                        onError={(e) => {
                          console.error('Error loading image:', e);
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  
                  {prayer.tags && prayer.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {prayer.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <div className="mt-3 text-sm text-gray-700">
                    <p className="line-clamp-3">{prayer.content}</p>
                  </div>
                </div>
                
                <div className="flex flex-col space-y-2 ml-4">
                  <button
                    onClick={() => toggleSuggested(prayer)}
                    className={`px-3 py-1 rounded text-sm font-medium ${
                      prayer.isSuggested
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                    }`}
                  >
                    {prayer.isSuggested ? 'Suggested' : 'Mark Suggested'}
                  </button>
                  
                  <button
                    onClick={() => handleEdit(prayer)}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm"
                  >
                    Edit
                  </button>
                  
                  <button
                    onClick={() => handleDelete(prayer.id)}
                    className="btn-danger"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {prayers.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          No prayers found. Add your first prayer to get started.
        </div>
      )}
    </div>
  )
}