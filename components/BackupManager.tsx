'use client';

import React, { useState, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs, doc, setDoc, addDoc } from 'firebase/firestore';

interface BackupManagerProps {
  className?: string;
}

const BackupManager: React.FC<BackupManagerProps> = ({ className = '' }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string>('');
  const [importStatus, setImportStatus] = useState<string>('');
  const [lastBackup, setLastBackup] = useState<string>('');
  const [lastImport, setLastImport] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const collectionsToExport = [
    'users', 
    'prayers', 
    'verses', 
    'prayerCategories', // This is the actual collection name in Firestore
    'versesOfTheDay',
    'userRecent',
    'admins'
  ];
  
  // Display names for collections
  const collectionDisplayNames: { [key: string]: string } = {
    'users': 'users',
    'prayers': 'prayers', 
    'verses': 'verses',
    'prayerCategories': 'categories',
    'versesOfTheDay': 'verses of the day',
    'userRecent': 'user recent',
    'admins': 'admins'
  };

  const exportCollection = async (collectionName: string) => {
    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const documents: any[] = [];
      
      querySnapshot.forEach((doc) => {
        documents.push({
          id: doc.id,
          data: doc.data()
        });
      });
      
      return { documents, error: null };
    } catch (error: any) {
      console.error(`Error exporting ${collectionName}:`, error.message);
      const displayName = collectionDisplayNames[collectionName] || collectionName;
      return { 
        documents: [], 
        error: error.message.includes('Missing or insufficient permissions') 
          ? `Missing permissions for ${displayName}` 
          : `Error accessing ${displayName}: ${error.message}`
      };
    }
  };

  const exportFirestore = async () => {
    setIsExporting(true);
    setExportStatus('Starting backup...');
    
    try {
      const exportData: { [key: string]: any[] } = {};
      let totalDocuments = 0;
      
      const exportErrors: string[] = [];
      
      for (const collectionName of collectionsToExport) {
        const displayName = collectionDisplayNames[collectionName] || collectionName;
        setExportStatus(`Exporting ${displayName}...`);
        const { documents, error } = await exportCollection(collectionName);
        
        // Use display name for the export data key
        const exportKey = collectionName === 'prayerCategories' ? 'categories' : 
                         collectionName === 'versesOfTheDay' ? 'versesOfTheDay' : collectionName;
        exportData[exportKey] = documents;
        totalDocuments += documents.length;
        
        if (error) {
          exportErrors.push(error);
        }
      }
      
      // Create downloadable file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `firestore-backup-${timestamp}.json`;
      
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      // Create download link
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      const backupTime = new Date().toLocaleString();
      setLastBackup(backupTime);
      
      if (exportErrors.length > 0) {
        setExportStatus(`Backup completed with warnings: ${totalDocuments} documents exported. Issues: ${exportErrors.join(', ')}`);
      } else {
        setExportStatus(`Backup completed successfully! ${totalDocuments} documents exported.`);
      }
      
      // Clear status after 8 seconds for longer messages
      setTimeout(() => {
        setExportStatus('');
      }, 8000);
      
    } catch (error: any) {
      setExportStatus(`Backup failed: ${error.message}`);
      setTimeout(() => {
        setExportStatus('');
      }, 5000);
    } finally {
      setIsExporting(false);
    }
  };

  const importCollection = async (collectionName: string, documents: any[]) => {
    let imported = 0;
    let errors = 0;
    
    for (const docData of documents) {
      try {
        const { id, data } = docData;
        if (id && data) {
          // Use the original document ID if available
          await setDoc(doc(db, collectionName, id), data);
          imported++;
        } else {
          // If no ID, let Firestore generate one
          await addDoc(collection(db, collectionName), docData.data || docData);
          imported++;
        }
      } catch (error: any) {
        console.error(`Error importing document to ${collectionName}:`, error.message);
        errors++;
      }
    }
    
    return { imported, errors };
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (file.type !== 'application/json') {
      setImportStatus('Please select a valid JSON file.');
      setTimeout(() => setImportStatus(''), 5000);
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const backupData = JSON.parse(content);
        importFirestore(backupData);
      } catch (error: any) {
        setImportStatus(`Failed to parse JSON file: ${error.message}`);
        setTimeout(() => setImportStatus(''), 5000);
      }
    };
    
    reader.readAsText(file);
  };

  const importFirestore = async (backupData: { [key: string]: any[] }) => {
    setIsImporting(true);
    setImportStatus('Starting import...');
    
    try {
      let totalImported = 0;
      let totalErrors = 0;
      const importErrors: string[] = [];
      
      for (const [backupKey, documents] of Object.entries(backupData)) {
        if (!Array.isArray(documents)) continue;
        
        // Map backup keys to actual Firestore collection names
        let actualCollectionName = backupKey;
        if (backupKey === 'categories') {
          actualCollectionName = 'prayerCategories';
        }
        
        // Only import collections we recognize
        const validCollections = [...collectionsToExport, 'categories', 'versesOfTheDay', 'userRecent'];
        if (validCollections.includes(backupKey) || validCollections.includes(actualCollectionName)) {
          const displayName = backupKey === 'categories' ? 'categories' : 
                             backupKey === 'versesOfTheDay' ? 'verses of the day' :
                             backupKey === 'userRecent' ? 'user recent' :
                             collectionDisplayNames[actualCollectionName] || actualCollectionName;
          
          setImportStatus(`Importing ${displayName} (${documents.length} documents)...`);
          const { imported, errors } = await importCollection(actualCollectionName, documents);
          totalImported += imported;
          totalErrors += errors;
          
          if (errors > 0) {
            importErrors.push(`${errors} errors in ${displayName}`);
          }
        }
      }
      
      const importTime = new Date().toLocaleString();
      setLastImport(importTime);
      
      if (totalErrors > 0) {
        const errorDetails = importErrors.length > 0 ? ` (${importErrors.join(', ')})` : '';
        setImportStatus(`Import completed with warnings: ${totalImported} documents imported, ${totalErrors} errors${errorDetails}.`);
      } else {
        setImportStatus(`Import completed successfully! ${totalImported} documents imported.`);
      }
      
      // Clear status after 8 seconds for longer messages
      setTimeout(() => {
        setImportStatus('');
      }, 8000);
      
    } catch (error: any) {
      setImportStatus(`Import failed: ${error.message}`);
      setTimeout(() => {
        setImportStatus('');
      }, 5000);
    } finally {
      setIsImporting(false);
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Database Backup & Restore</h2>
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </div>
      </div>
      
      <div className="space-y-6">
        <div className="text-sm text-gray-600">
          <p>Export and import Firestore collections for backup and restore purposes.</p>
          <p className="mt-1">Collections: {Object.values(collectionDisplayNames).join(', ')}</p>
          <p className="mt-1 text-xs text-amber-600">Note: Some collections may require admin authentication to export/import.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-500">
          {lastBackup && (
            <div>
              <span className="font-medium">Last backup:</span> {lastBackup}
            </div>
          )}
          {lastImport && (
            <div>
              <span className="font-medium">Last import:</span> {lastImport}
            </div>
          )}
        </div>
        
        {(exportStatus || importStatus) && (
          <div className="space-y-2">
            {exportStatus && (
              <div className={`text-sm p-3 rounded-md ${
                exportStatus.includes('failed') || exportStatus.includes('Error')
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : exportStatus.includes('completed')
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}>
                <strong>Export:</strong> {exportStatus}
              </div>
            )}
            {importStatus && (
              <div className={`text-sm p-3 rounded-md ${
                importStatus.includes('failed') || importStatus.includes('Error')
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : importStatus.includes('completed') || importStatus.includes('successfully')
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : importStatus.includes('warnings')
                  ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}>
                <strong>Import:</strong> {importStatus}
              </div>
            )}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={exportFirestore}
            disabled={isExporting || isImporting}
            className={`py-2 px-4 rounded-md font-medium transition-colors ${
              isExporting || isImporting
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
            }`}
          >
            {isExporting ? (
              <div className="flex items-center justify-center space-x-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Exporting...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
                <span>Export Backup</span>
              </div>
            )}
          </button>
          
          <button
            onClick={triggerFileUpload}
            disabled={isExporting || isImporting}
            className={`py-2 px-4 rounded-md font-medium transition-colors ${
              isExporting || isImporting
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
            }`}
          >
            {isImporting ? (
              <div className="flex items-center justify-center space-x-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Importing...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span>Import Backup</span>
              </div>
            )}
          </button>
        </div>
        
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".json"
          className="hidden"
        />
        
        <div className="text-xs text-gray-500 space-y-1">
          <p><strong>Export:</strong> Downloads a JSON backup file to your device automatically.</p>
          <p><strong>Import:</strong> Select a JSON backup file to restore data to Firestore.</p>
          <p><strong>Warning:</strong> Import will overwrite existing documents with the same IDs.</p>
        </div>
      </div>
    </div>
  );
};

export default BackupManager;