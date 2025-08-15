'use client'

import { useState, useEffect } from 'react'
import { User } from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

interface InitialAdminSetupProps {
  user: User
}

export default function InitialAdminSetup({ user }: InitialAdminSetupProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [message, setMessage] = useState('')

  const checkAdminStatus = async () => {
    try {
      const adminDoc = await getDoc(doc(db, 'admins', user.uid))
      setIsAdmin(adminDoc.exists())
    } catch (error) {
      console.error('Error checking admin status:', error)
      setIsAdmin(false)
    }
  }

  const createInitialAdmin = async () => {
    setIsLoading(true)
    setMessage('')
    
    try {
      // Check if any admin exists
      const adminDoc = await getDoc(doc(db, 'admins', user.uid))
      
      if (adminDoc.exists()) {
        setMessage('You are already an admin!')
        setIsAdmin(true)
        return
      }

      // Create the admin document
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email,
        role: 'admin',
        createdAt: new Date().toISOString(),
        createdBy: 'initial-setup'
      })

      setMessage('Successfully created admin account!')
      setIsAdmin(true)
    } catch (error: any) {
      console.error('Error creating admin:', error)
      setMessage(`Error: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  // Check admin status on component mount
  useEffect(() => {
    checkAdminStatus()
  }, [])

  if (isAdmin === null) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
        <p className="text-blue-800">Checking admin status...</p>
      </div>
    )
  }

  if (isAdmin) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold text-green-800 mb-2">Admin Access Confirmed</h3>
        <p className="text-green-700">You have admin privileges and can manage all content.</p>
      </div>
    )
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6">
      <div className="flex items-center mb-4">
        <svg className="h-5 w-5 text-yellow-600" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
        <h3 className="text-sm font-medium text-black ml-2">
          Initial Admin Setup
        </h3>
      </div>
      <div className="text-sm text-black mb-4">
        No admin account detected. Click the button below to create your admin account and gain access to manage prayers, categories, and verses.
      </div>
      
      <button
        onClick={createInitialAdmin}
        disabled={isLoading}
        className="bg-yellow-400 hover:bg-yellow-500 text-black px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
      >
        {isLoading ? 'Creating Admin Account...' : 'Create Admin Account'}
      </button>
      
      {message && (
        <div className={`mt-4 p-3 rounded text-xs ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-yellow-50 text-black border border-yellow-200'}`}>
          {message}
        </div>
      )}
      <div className="mt-4 text-xs text-gray-600">
        This will grant you full administrative access to the application.
      </div>
    </div>
  )
}