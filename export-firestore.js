const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase Admin SDK
let credential;
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  credential = admin.credential.applicationDefault();
} else {
  const serviceAccount = require('./servicekey.json');
  credential = admin.credential.cert(serviceAccount);
}

admin.initializeApp({
  credential: credential,
  projectId: 'iprayust'
});

const db = admin.firestore();

async function exportCollection(collectionName) {
  console.log(`Exporting collection: ${collectionName}`);
  const snapshot = await db.collection(collectionName).get();
  const data = [];
  
  snapshot.forEach(doc => {
    data.push({
      id: doc.id,
      data: doc.data()
    });
  });
  
  return data;
}

async function exportAllCollections() {
  try {
    // Create backup folder
    const backupDir = './backup-folder';
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    // List of collections to export
    const collections = ['users', 'prayers', 'verses', 'categories', 'admins'];
    const exportData = {};
    
    for (const collectionName of collections) {
      try {
        const data = await exportCollection(collectionName);
        exportData[collectionName] = data;
        console.log(`✓ Exported ${data.length} documents from ${collectionName}`);
      } catch (error) {
        console.log(`⚠ Collection ${collectionName} might not exist or is empty:`, error.message);
        exportData[collectionName] = [];
      }
    }
    
    // Save to JSON file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `firestore-backup-${timestamp}.json`;
    const filepath = path.join(backupDir, filename);
    
    fs.writeFileSync(filepath, JSON.stringify(exportData, null, 2));
    console.log(`\n🎉 Backup completed successfully!`);
    console.log(`📁 Backup saved to: ${filepath}`);
    console.log(`📊 Total collections exported: ${Object.keys(exportData).length}`);
    
    // Print summary
    Object.entries(exportData).forEach(([collection, data]) => {
      console.log(`   - ${collection}: ${data.length} documents`);
    });
    
  } catch (error) {
    console.error('Error during export:', error);
  } finally {
    process.exit(0);
  }
}

exportAllCollections();