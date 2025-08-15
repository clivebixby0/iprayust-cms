'use client'

import { useState } from 'react'
import { auth, db } from '../lib/firebase'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { User } from 'firebase/auth'

interface AdminSetupProps {
  user: User
}

export default function AdminSetup({ user }: AdminSetupProps) {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)

  const checkAdminStatus = async () => {
    try {
      const adminDoc = await getDoc(doc(db, 'admins', user.uid))
      setIsAdmin(adminDoc.exists())
      if (adminDoc.exists()) {
        setMessage('You already have admin permissions!')
      } else {
        setMessage('You do not have admin permissions yet.')
      }
    } catch (error) {
      console.error('Error checking admin status:', error)
      setMessage('Error checking admin status. You may need to set up admin permissions.')
      setIsAdmin(false)
    }
  }

  const setupAdmin = async () => {
    setLoading(true)
    setMessage('')
    
    try {
      // Add current user to admins collection
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email,
        role: 'admin',
        createdAt: new Date()
      })
      
      setMessage('Admin permissions granted successfully! You can now manage prayers, categories, and verses.')
      setIsAdmin(true)
    } catch (error) {
      console.error('Error setting up admin:', error)
      setMessage('Error setting up admin permissions. Please check the console for details.')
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
            Admin Setup
          </h3>
        </div>
      </div>
      
      <div className="text-sm text-black mb-4">
        <p className="mb-2">
          To use the CMS features (create/edit prayers, categories, verses), you need admin permissions.
        </p>
        <p className="mb-4">
          Current user: <strong>{user.email}</strong>
        </p>
        
        {message && (
          <div className={`p-3 rounded-md text-sm ${
              message.includes('successfully') || message.includes('already have')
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
          onClick={checkAdminStatus}
          disabled={loading}
          className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
        >
          Check Admin Status
        </button>
        
        {isAdmin === false && (
          <button
            onClick={setupAdmin}
            disabled={loading}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Setting up...' : 'Grant Admin Permissions'}
          </button>
        )}
      </div>
      
      <div className="mt-4 text-xs text-gray-600">
        <p><strong>Note:</strong> This will create an 'admins' collection in Firestore and add your user ID to it.</p>
        <p>This is required for the Firestore security rules to allow write operations.</p>
      </div>
    </div>
  )
}