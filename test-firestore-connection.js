const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
const serviceAccount = require('./servicekey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'iprayust'
});

const db = admin.firestore();

async function testConnection() {
  try {
    console.log('Testing Firestore connection...');
    
    // Try to list collections
    const collections = await db.listCollections();
    console.log('✓ Successfully connected to Firestore!');
    console.log(`Found ${collections.length} collections:`);
    
    for (const collection of collections) {
      console.log(`- ${collection.id}`);
      
      // Try to get a few documents from each collection
      try {
        const snapshot = await collection.limit(3).get();
        console.log(`  └─ ${snapshot.size} documents (showing first 3)`);
        
        snapshot.forEach(doc => {
          console.log(`     • ${doc.id}`);
        });
      } catch (error) {
        console.log(`  └─ Error reading documents: ${error.message}`);
      }
    }
    
    if (collections.length === 0) {
      console.log('\n⚠️  No collections found. The database might be empty.');
    }
    
  } catch (error) {
    console.error('❌ Error connecting to Firestore:', error.message);
    console.error('Full error:', error);
  } finally {
    process.exit(0);
  }
}

testConnection();