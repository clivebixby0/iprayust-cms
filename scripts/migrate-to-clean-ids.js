const admin = require('firebase-admin');
const serviceAccount = require('../servicekey.json');

// Import document utilities for clean IDs
const {
  generatePrayerDocumentId,
  generateCategoryDocumentId,
  generateSuggestedPrayerDocumentId,
  generateUserDocumentId,
  isCleanDocumentId,
  cleanExistingDocumentId,
  generateUniqueDocumentId,
  validateFirebaseDocumentId
} = require('../utils/documentUtils.js');

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: 'iprayust'
  });
}

const db = admin.firestore();

/**
 * Migration script to convert existing Firebase documents to use clean, readable IDs
 * This script will:
 * 1. Analyze existing documents
 * 2. Generate clean IDs for documents that need migration
 * 3. Create new documents with clean IDs
 * 4. Update references between documents
 * 5. Remove old documents with jumbled IDs
 */

async function migrateToCleanIds() {
  console.log('🚀 Starting migration to clean document IDs...');
  
  try {
    // Step 1: Migrate Prayer Categories
    console.log('\n📁 Migrating Prayer Categories...');
    await migratePrayerCategories();
    
    // Step 2: Migrate Prayers (depends on categories being migrated first)
    console.log('\n🙏 Migrating Prayers...');
    await migratePrayers();
    
    // Step 3: Migrate User Documents
    console.log('\n👤 Migrating User Documents...');
    await migrateUserDocuments();
    
    // Step 4: Migrate Verses of the Day
    console.log('\n📖 Migrating Verses of the Day...');
    await migrateVersesOfTheDay();
    
    console.log('\n🎉 Migration completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('1. Test the application to ensure all functionality works');
    console.log('2. Verify that all references between documents are correct');
    console.log('3. Monitor for any issues in the next few days');
    console.log('4. Consider running a backup verification script');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.log('\n🔄 You may need to restore from backup and try again.');
  } finally {
    process.exit(0);
  }
}

async function migratePrayerCategories() {
  const categoriesRef = db.collection('prayerCategories');
  const snapshot = await categoriesRef.get();
  
  if (snapshot.empty) {
    console.log('  ℹ️  No prayer categories found to migrate');
    return new Map(); // Return empty map for category ID mapping
  }
  
  const categoryIdMap = new Map(); // Old ID -> New ID mapping
  const migratedCategories = [];
  
  // Analyze existing categories
  snapshot.forEach(doc => {
    const data = doc.data();
    const oldId = doc.id;
    
    if (isCleanDocumentId(oldId)) {
      console.log(`  ✅ Category '${data.title || data.name}' already has clean ID: ${oldId}`);
      categoryIdMap.set(oldId, oldId); // Map to itself
      return;
    }
    
    // Generate clean ID
    const title = data.title || data.name || 'Unknown Category';
    const newId = generateCategoryDocumentId(title);
    
    // Ensure uniqueness
    const existingIds = Array.from(categoryIdMap.values());
    const uniqueId = generateUniqueDocumentId(newId, existingIds);
    
    categoryIdMap.set(oldId, uniqueId);
    migratedCategories.push({
      oldId,
      newId: uniqueId,
      data: {
        ...data,
        title: title, // Ensure we have a title field
        migratedAt: new Date().toISOString(),
        originalId: oldId
      }
    });
    
    console.log(`  🔄 Category '${title}': ${oldId} -> ${uniqueId}`);
  });
  
  // Create new documents with clean IDs
  for (const category of migratedCategories) {
    const validation = validateFirebaseDocumentId(category.newId);
    if (!validation.valid) {
      console.error(`  ❌ Invalid ID for category '${category.data.title}': ${validation.error}`);
      continue;
    }
    
    await categoriesRef.doc(category.newId).set(category.data);
    console.log(`  ✅ Created category with clean ID: ${category.newId}`);
  }
  
  // Delete old documents
  for (const category of migratedCategories) {
    await categoriesRef.doc(category.oldId).delete();
    console.log(`  🗑️  Deleted old category: ${category.oldId}`);
  }
  
  console.log(`  📊 Migrated ${migratedCategories.length} categories`);
  return categoryIdMap;
}

async function migratePrayers() {
  const prayersRef = db.collection('prayers');
  const snapshot = await prayersRef.get();
  
  if (snapshot.empty) {
    console.log('  ℹ️  No prayers found to migrate');
    return;
  }
  
  // Get category mapping for reference updates
  const categoriesSnapshot = await db.collection('prayerCategories').get();
  const categoryMap = new Map();
  categoriesSnapshot.forEach(doc => {
    const data = doc.data();
    const title = data.title || data.name;
    if (title) {
      categoryMap.set(title, doc.id);
    }
  });
  
  const migratedPrayers = [];
  
  // Analyze existing prayers
  snapshot.forEach(doc => {
    const data = doc.data();
    const oldId = doc.id;
    
    if (isCleanDocumentId(oldId)) {
      console.log(`  ✅ Prayer '${data.title}' already has clean ID: ${oldId}`);
      return;
    }
    
    // Generate clean ID
    const title = data.title || 'Unknown Prayer';
    let categoryTitle = null;
    
    // Try to find category title from category ID
    if (data.category || data.categoryId) {
      const categoryId = data.category || data.categoryId;
      // Find category by ID to get title
      const categoryDoc = categoriesSnapshot.docs.find(cat => cat.id === categoryId);
      if (categoryDoc) {
        categoryTitle = categoryDoc.data().title || categoryDoc.data().name;
      }
    }
    
    const newId = generatePrayerDocumentId(title, categoryTitle);
    
    // Ensure uniqueness
    const existingIds = migratedPrayers.map(p => p.newId);
    const uniqueId = generateUniqueDocumentId(newId, existingIds);
    
    // Update category reference to use clean ID if available
    let updatedData = { ...data };
    if (categoryTitle && categoryMap.has(categoryTitle)) {
      updatedData.category = categoryMap.get(categoryTitle);
    }
    
    migratedPrayers.push({
      oldId,
      newId: uniqueId,
      data: {
        ...updatedData,
        migratedAt: new Date().toISOString(),
        originalId: oldId
      }
    });
    
    console.log(`  🔄 Prayer '${title}': ${oldId} -> ${uniqueId}`);
  });
  
  // Create new documents with clean IDs
  for (const prayer of migratedPrayers) {
    const validation = validateFirebaseDocumentId(prayer.newId);
    if (!validation.valid) {
      console.error(`  ❌ Invalid ID for prayer '${prayer.data.title}': ${validation.error}`);
      continue;
    }
    
    await prayersRef.doc(prayer.newId).set(prayer.data);
    console.log(`  ✅ Created prayer with clean ID: ${prayer.newId}`);
  }
  
  // Delete old documents
  for (const prayer of migratedPrayers) {
    await prayersRef.doc(prayer.oldId).delete();
    console.log(`  🗑️  Deleted old prayer: ${prayer.oldId}`);
  }
  
  console.log(`  📊 Migrated ${migratedPrayers.length} prayers`);
}

async function migrateUserDocuments() {
  const collections = ['userRecent', 'userBookmarks', 'userStats'];
  
  for (const collectionName of collections) {
    const collectionRef = db.collection(collectionName);
    const snapshot = await collectionRef.get();
    
    if (snapshot.empty) {
      console.log(`  ℹ️  No ${collectionName} documents found to migrate`);
      continue;
    }
    
    const migratedDocs = [];
    
    snapshot.forEach(doc => {
      const data = doc.data();
      const oldId = doc.id;
      
      if (isCleanDocumentId(oldId) && oldId.startsWith('user-')) {
        console.log(`  ✅ ${collectionName} document already has clean ID: ${oldId}`);
        return;
      }
      
      // Extract user ID and generate clean document ID
      const userId = oldId; // Assuming the document ID is the user ID
      const type = collectionName.replace('user', '').toLowerCase();
      const newId = generateUserDocumentId(userId, type);
      
      migratedDocs.push({
        oldId,
        newId,
        data: {
          ...data,
          migratedAt: new Date().toISOString(),
          originalId: oldId
        }
      });
      
      console.log(`  🔄 ${collectionName}: ${oldId} -> ${newId}`);
    });
    
    // Create new documents with clean IDs
    for (const doc of migratedDocs) {
      const validation = validateFirebaseDocumentId(doc.newId);
      if (!validation.valid) {
        console.error(`  ❌ Invalid ID for ${collectionName}: ${validation.error}`);
        continue;
      }
      
      await collectionRef.doc(doc.newId).set(doc.data);
      console.log(`  ✅ Created ${collectionName} with clean ID: ${doc.newId}`);
    }
    
    // Delete old documents
    for (const doc of migratedDocs) {
      await collectionRef.doc(doc.oldId).delete();
      console.log(`  🗑️  Deleted old ${collectionName}: ${doc.oldId}`);
    }
    
    console.log(`  📊 Migrated ${migratedDocs.length} ${collectionName} documents`);
  }
}

async function migrateVersesOfTheDay() {
  const versesRef = db.collection('versesOfTheDay');
  const snapshot = await versesRef.get();
  
  if (snapshot.empty) {
    console.log('  ℹ️  No verses of the day found to migrate');
    return;
  }
  
  const migratedVerses = [];
  
  snapshot.forEach(doc => {
    const data = doc.data();
    const oldId = doc.id;
    
    // Verses of the day should use date format (YYYY-MM-DD)
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    if (datePattern.test(oldId)) {
      console.log(`  ✅ Verse already has clean date ID: ${oldId}`);
      return;
    }
    
    // Try to extract date from data or use current date
    let newId = data.date || new Date().toISOString().split('T')[0];
    
    // Ensure it's a valid date format
    if (!datePattern.test(newId)) {
      newId = new Date().toISOString().split('T')[0];
    }
    
    migratedVerses.push({
      oldId,
      newId,
      data: {
        ...data,
        date: newId, // Ensure date field matches document ID
        migratedAt: new Date().toISOString(),
        originalId: oldId
      }
    });
    
    console.log(`  🔄 Verse: ${oldId} -> ${newId}`);
  });
  
  // Create new documents with clean IDs
  for (const verse of migratedVerses) {
    const validation = validateFirebaseDocumentId(verse.newId);
    if (!validation.valid) {
      console.error(`  ❌ Invalid ID for verse: ${validation.error}`);
      continue;
    }
    
    await versesRef.doc(verse.newId).set(verse.data);
    console.log(`  ✅ Created verse with clean ID: ${verse.newId}`);
  }
  
  // Delete old documents
  for (const verse of migratedVerses) {
    await versesRef.doc(verse.oldId).delete();
    console.log(`  🗑️  Deleted old verse: ${verse.oldId}`);
  }
  
  console.log(`  📊 Migrated ${migratedVerses.length} verses`);
}

// Dry run function to preview changes without making them
async function dryRunMigration() {
  console.log('🔍 DRY RUN: Analyzing documents for migration...');
  
  const collections = ['prayerCategories', 'prayers', 'userRecent', 'userBookmarks', 'userStats', 'versesOfTheDay'];
  
  for (const collectionName of collections) {
    console.log(`\n📁 Analyzing ${collectionName}:`);
    const snapshot = await db.collection(collectionName).get();
    
    if (snapshot.empty) {
      console.log(`  ℹ️  No documents found`);
      continue;
    }
    
    let cleanCount = 0;
    let needsMigration = 0;
    
    snapshot.forEach(doc => {
      const data = doc.data();
      const id = doc.id;
      
      if (isCleanDocumentId(id)) {
        cleanCount++;
      } else {
        needsMigration++;
        const title = data.title || data.name || 'Unknown';
        console.log(`  🔄 Needs migration: ${id} (${title})`);
      }
    });
    
    console.log(`  📊 Clean IDs: ${cleanCount}, Need migration: ${needsMigration}`);
  }
}

// Main execution
if (process.argv.includes('--dry-run')) {
  dryRunMigration();
} else {
  migrateToCleanIds();
}