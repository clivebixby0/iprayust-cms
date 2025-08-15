'use client'

import { useState } from 'react'
import { db } from '../lib/firebase'
import { collection, addDoc, getDocs, setDoc, doc } from 'firebase/firestore'
import { generatePrayerDocumentId, generateCategoryDocumentId, validateFirebaseDocumentId } from '../utils/documentUtils'

export default function DataInitializer() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [initialized, setInitialized] = useState(false)

  const checkExistingData = async () => {
    try {
      const categoriesSnapshot = await getDocs(collection(db, 'prayerCategories'))
      const prayersSnapshot = await getDocs(collection(db, 'prayers'))
      const versesSnapshot = await getDocs(collection(db, 'versesOfTheDay'))
      
      const hasData = categoriesSnapshot.size > 0 || prayersSnapshot.size > 0 || versesSnapshot.size > 0
      
      if (hasData) {
        setMessage(`Data already exists: ${categoriesSnapshot.size} categories, ${prayersSnapshot.size} prayers, ${versesSnapshot.size} verses`)
        setInitialized(true)
      } else {
        setMessage('No data found. You can initialize sample data below.')
        setInitialized(false)
      }
    } catch (error) {
      console.error('Error checking data:', error)
      setMessage('Error checking existing data. Make sure you have admin permissions.')
    }
  }

  const initializeData = async () => {
    setLoading(true)
    setMessage('Initializing data...')
    
    try {
      // Create sample prayer categories
      const categories = [
        {
          title: 'Morning Prayers',
          description: 'Prayers to start your day with God',
          icon: 'morning',
          order: 1
        },
        {
          title: 'Evening Prayers',
          description: 'Prayers to end your day in gratitude',
          icon: 'evening',
          order: 2
        },
        {
          title: 'Novenas',
          description: 'Nine-day prayer devotions',
          icon: 'rosary',
          order: 3
        },
        {
          title: 'Rosary',
          description: 'Marian prayers and meditations',
          icon: 'devotion',
          order: 4
        }
      ]

      console.log('Creating prayer categories...')
      const categoryIds: { [key: string]: string } = {}
      for (const category of categories) {
        const cleanId = generateCategoryDocumentId(category.title)
        
        // Validate the generated ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID for category '${category.title}': ${validation.error}`)
        }
        
        await setDoc(doc(db, 'prayerCategories', cleanId), category)
        categoryIds[category.title] = cleanId
        console.log(`Created category: ${category.title} with ID: ${cleanId}`)
      }

      // Create sample prayers
      const prayers = [
        {
          title: 'Morning Offering',
          content: 'O Jesus, through the Immaculate Heart of Mary, I offer You my prayers, works, joys, and sufferings of this day for all the intentions of Your Sacred Heart, in union with the Holy Sacrifice of the Mass throughout the world, in reparation for my sins, for the intentions of all my relatives and friends, and in particular for the intentions of the Holy Father. Amen.',
          category: categoryIds['Morning Prayers'] || 'morning',
          description: 'A traditional morning prayer to offer the day to God',
          tags: ['morning', 'offering', 'daily'],
          order: 1
        },
        {
          title: 'Evening Prayer',
          content: 'Lord, thank You for this day. Forgive me for my failures and help me to forgive others. Protect my family and friends through the night. Give me rest and prepare me for tomorrow. In Jesus name, Amen.',
          category: categoryIds['Evening Prayers'] || 'evening',
          description: 'A simple evening prayer of gratitude and protection',
          tags: ['evening', 'gratitude', 'protection'],
          order: 1
        },
        {
          title: 'Hail Mary',
          content: 'Hail Mary, full of grace, the Lord is with thee. Blessed art thou amongst women, and blessed is the fruit of thy womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
          category: categoryIds['Rosary'] || 'rosary',
          description: 'The traditional Hail Mary prayer',
          tags: ['rosary', 'mary', 'traditional'],
          order: 1
        }
      ]

      console.log('Creating sample prayers...')
      for (const prayer of prayers) {
        // Find category title for clean ID generation
        const categoryTitle = Object.keys(categoryIds).find(title => categoryIds[title] === prayer.category) || ''
        const cleanId = generatePrayerDocumentId(prayer.title, categoryTitle)
        
        // Validate the generated ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID for prayer '${prayer.title}': ${validation.error}`)
        }
        
        await setDoc(doc(db, 'prayers', cleanId), prayer)
        console.log(`Created prayer: ${prayer.title} with ID: ${cleanId}`)
      }

      // Create sample verse of the day
      const verses = [
        {
          date: new Date().toISOString().split('T')[0], // Today's date
          verse: 'For I know the plans I have for you, declares the Lord, plans for welfare and not for evil, to give you a future and a hope.',
          reference: 'Jeremiah 29:11',
          reflection: 'God has a perfect plan for each of our lives. Even in difficult times, we can trust that He is working all things together for our good.'
        },
        {
          date: new Date(Date.now() + 24*60*60*1000).toISOString().split('T')[0], // Tomorrow's date
          verse: 'Be strong and courageous. Do not be afraid or terrified because of them, for the Lord your God goes with you; he will never leave you nor forsake you.',
          reference: 'Deuteronomy 31:6',
          reflection: 'In times of uncertainty and fear, we can find comfort in knowing that God is always with us, providing strength and courage for every challenge we face.'
        }
      ]

      console.log('Creating verses of the day...')
      for (const verse of verses) {
        // Use date as document ID
        const cleanId = verse.date
        
        // Validate the date as document ID
        const validation = validateFirebaseDocumentId(cleanId)
        if (!validation.valid) {
          throw new Error(`Invalid document ID for verse '${verse.reference}': ${validation.error}`)
        }
        
        await setDoc(doc(db, 'versesOfTheDay', cleanId), verse)
        console.log(`Created verse: ${verse.reference} with ID: ${cleanId}`)
      }

      setMessage('Sample data initialized successfully! Created 4 categories, 3 prayers, and 2 verses.')
      setInitialized(true)
      
    } catch (error) {
      console.error('Error initializing data:', error)
      setMessage('Error initializing data. Make sure you have admin permissions and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
      <div className="flex items-center mb-4">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-600" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-black">
            Sample Data Initialization
          </h3>
        </div>
      </div>
      
      <div className="text-sm text-black mb-4">
        <p className="mb-2">
          Initialize your CMS with sample prayer categories, prayers, and verses to get started quickly.
        </p>
        
        {message && (
          <div className={`p-3 rounded-md text-sm ${
              message.includes('successfully') || message.includes('already exists')
                ? 'bg-green-50 text-green-700 border border-green-200' 
                : message.includes('Error')
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-yellow-50 text-black border border-yellow-200'
            }`}>
            {message}
          </div>
        )}
      </div>
      
      <div className="flex space-x-3">
        <button
          onClick={checkExistingData}
          disabled={loading}
          className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
        >
          Check Existing Data
        </button>
        
        {!initialized && (
          <button
            onClick={initializeData}
            disabled={loading}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Initializing...' : 'Initialize Sample Data'}
          </button>
        )}
      </div>
      
      <div className="mt-4 text-xs text-gray-600">
        <p><strong>Note:</strong> This will create sample categories, prayers, and verses in your Firestore database.</p>
        <p>Make sure you have admin permissions before running this initialization.</p>
      </div>
    </div>
  )
}