'use client'

import { useState } from 'react'
import { db } from '../lib/firebase'
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore'

export default function DataRepair() {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [problems, setProblems] = useState<any[]>([])

  const analyzeData = async () => {
    setLoading(true)
    setMessage('Analyzing database...')
    
    try {
      // Get all categories
      const categoriesSnapshot = await getDocs(collection(db, 'prayerCategories'))
      const categoryIds = new Set()
      const categoryTitles = new Set()
      
      categoriesSnapshot.forEach(doc => {
        const data = doc.data()
        categoryIds.add(doc.id)
        categoryTitles.add(data.title)
      })
      
      // Get all prayers and find problems
      const prayersSnapshot = await getDocs(collection(db, 'prayers'))
      const problemPrayers: any[] = []
      
      prayersSnapshot.forEach(doc => {
        const data = doc.data()
        const category = data.category
        
        // Check if category is valid
        if (category === undefined || category === null) {
          problemPrayers.push({ 
            id: doc.id, 
            title: data.title, 
            issue: 'undefined category',
            currentCategory: category
          })
        } else if (!categoryIds.has(category) && !categoryTitles.has(category)) {
          problemPrayers.push({ 
            id: doc.id, 
            title: data.title, 
            issue: `invalid category: ${category}`,
            currentCategory: category
          })
        }
      })
      
      setProblems(problemPrayers)
      
      if (problemPrayers.length === 0) {
        setMessage('No data problems found! All prayers have valid categories.')
      } else {
        setMessage(`Found ${problemPrayers.length} prayers with category issues:`)
      }
      
    } catch (error) {
      console.error('Error analyzing data:', error)
      setMessage('Error analyzing data. Make sure you have admin permissions.')
    } finally {
      setLoading(false)
    }
  }

  const fixProblems = async () => {
    if (problems.length === 0) {
      setMessage('No problems to fix!')
      return
    }

    setLoading(true)
    setMessage('Fixing prayer categories...')
    
    try {
      // Fix the problematic prayers by assigning appropriate categories
      const fixes = [
        {
          id: 'evening-peace',
          category: 'devotional'
        },
        {
          id: 'healing-strength',
          category: 'devotional'
        },
        {
          id: 'morning-gratitude',
          category: 'devotional'
        }
      ]
      
      let fixedCount = 0
      
      for (const problem of problems) {
        const fix = fixes.find(f => f.id === problem.id)
        if (fix) {
          await updateDoc(doc(db, 'prayers', problem.id), {
            category: fix.category,
            updatedAt: new Date().toISOString()
          })
          fixedCount++
        }
      }
      
      setMessage(`Fixed ${fixedCount} prayers! The mobile app should now display all prayers properly.`)
      setProblems([])
      
    } catch (error) {
      console.error('Error fixing problems:', error)
      setMessage('Error fixing problems. Make sure you have admin permissions.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">Database Repair</h2>
      <p className="text-sm text-gray-600 mb-4">
        This tool helps identify and fix data issues that might prevent prayers and categories from appearing in the mobile app.
      </p>
      
      <div className="space-y-4">
        <div className="flex gap-4">
          <button
            onClick={analyzeData}
            disabled={loading}
            className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Analyzing...' : 'Analyze Database'}
          </button>
          
          {problems.length > 0 && (
            <button
              onClick={fixProblems}
              disabled={loading}
              className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Fixing...' : `Fix ${problems.length} Problems`}
            </button>
          )}
        </div>
        
        {message && (
          <div className={`p-4 rounded-lg text-sm font-medium ${
             message.includes('No data problems') || message.includes('Fixed') ? 'bg-green-50 text-green-800' :
             message.includes('Found') && message.includes('issues') ? 'bg-yellow-50 text-yellow-800' :
             message.includes('Error') ? 'bg-red-50 text-red-800' :
             'bg-yellow-50 text-black'
           }`}>
            <p className="text-sm font-medium">{message}</p>
          </div>
        )}
        
        {problems.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <h3 className="text-sm font-medium text-yellow-800 mb-2">Problems Found:</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              {problems.map((problem, index) => (
                <li key={index}>
                  <strong>{problem.title}</strong> ({problem.id}): {problem.issue}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}