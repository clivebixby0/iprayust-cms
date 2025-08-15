'use client'

import { useState, useEffect } from 'react'
import { db } from '../lib/firebase'
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy, setDoc } from 'firebase/firestore'
import { VerseOfTheDay } from '../types'
import { validateFirebaseDocumentId } from '../utils/documentUtils'

export default function VerseManagement() {
  const [verses, setVerses] = useState<VerseOfTheDay[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingVerse, setEditingVerse] = useState<VerseOfTheDay | null>(null)
  const [formData, setFormData] = useState({
    date: '',
    verse: '',
    reference: '',
    reflection: ''
  })

  useEffect(() => {
    fetchVerses()
  }, [])

  const fetchVerses = async () => {
    try {
      const q = query(collection(db, 'versesOfTheDay'), orderBy('date', 'desc'))
      const querySnapshot = await getDocs(q)
      const versesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as VerseOfTheDay[]
      setVerses(versesData)
    } catch (error) {
      console.error('Error fetching verses:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const verseData = {
        date: formData.date,
        verse: formData.verse,
        reference: formData.reference,
        reflection: formData.reflection || undefined
      }

      if (editingVerse) {
        await updateDoc(doc(db, 'versesOfTheDay', editingVerse.id), verseData)
      } else {
        // Use date as document ID for verses of the day
        const cleanId = formData.date // Date format: YYYY-MM-DD
        
        // Validate the date as document ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID: ${validation.error}`)
        }
        
        await setDoc(doc(db, 'versesOfTheDay', cleanId), verseData)
      }

      resetForm()
      fetchVerses()
    } catch (error) {
      console.error('Error saving verse:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (verse: VerseOfTheDay) => {
    setEditingVerse(verse)
    setFormData({
      date: verse.date,
      verse: verse.verse,
      reference: verse.reference,
      reflection: verse.reflection || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (verseId: string) => {
    if (confirm('Are you sure you want to delete this verse?')) {
      try {
        await deleteDoc(doc(db, 'versesOfTheDay', verseId))
        fetchVerses()
      } catch (error) {
        console.error('Error deleting verse:', error)
      }
    }
  }

  const resetForm = () => {
    setFormData({
      date: '',
      verse: '',
      reference: '',
      reflection: ''
    })
    setEditingVerse(null)
    setShowForm(false)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (loading && verses.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mx-auto"></div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Verse of the Day Management</h2>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          Add New Verse
        </button>
      </div>

      {showForm && (
        <div className="mb-8 bg-gray-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium mb-4">
            {editingVerse ? 'Edit Verse' : 'Add New Verse'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reference *
                </label>
                <input
                  type="text"
                  required
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., John 3:16"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Verse *
              </label>
              <textarea
                required
                rows={4}
                value={formData.verse}
                onChange={(e) => setFormData({ ...formData, verse: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter the verse text..."
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reflection (Optional)
              </label>
              <textarea
                rows={4}
                value={formData.reflection}
                onChange={(e) => setFormData({ ...formData, reflection: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter a reflection or meditation on this verse..."
              />
            </div>
            
            <div className="flex space-x-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary px-6 py-2 disabled:opacity-50"
              >
                {loading ? 'Saving...' : editingVerse ? 'Update Verse' : 'Add Verse'}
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

      <div className="space-y-6">
        {verses.map((verse) => (
          <div key={verse.id} className="border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">{formatDate(verse.date)}</h3>
                <p className="text-sm text-blue-600 font-medium">{verse.reference}</p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(verse)}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(verse.id)}
                  className="btn-danger"
                >
                  Delete
                </button>
              </div>
            </div>
            
            <div className="mb-4">
              <p className="text-gray-800 italic text-lg leading-relaxed">
                "{verse.verse}"
              </p>
            </div>
            
            {verse.reflection && (
              <div className="bg-gray-50 p-4 rounded-md">
                <h4 className="font-medium text-gray-900 mb-2">Reflection:</h4>
                <p className="text-gray-700 text-sm leading-relaxed">{verse.reflection}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {verses.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          No verses found. Add your first verse to get started.
        </div>
      )}
    </div>
  )
}