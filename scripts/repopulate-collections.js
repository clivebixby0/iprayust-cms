const admin = require('firebase-admin');
const serviceAccount = require('../servicekey.json'); // Using the existing service key from root

// Import document utilities for clean IDs
const {
  generatePrayerDocumentId,
  generateCategoryDocumentId,
  sanitizeForDocumentId
} = require('../utils/documentUtils.js');

// Initialize Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'iprayust'
});

const db = admin.firestore();

async function repopulateCollections() {
  try {
    console.log('Starting to repopulate collections...');

    // Sample admin user - using actual UID from Firebase Auth
    const adminData = {
      uid: 'BLOol4b7n1aJW7hqEA2gSjhF6Ot1', // carlmacabales31@gmail.com
      email: 'carlmacabales31@gmail.com',
      displayName: 'Carl Macabales',
      role: 'admin',
      createdAt: new Date().toISOString(),
      createdBy: 'repopulation-script'
    };

    // Create admin document
    await db.collection('admins').doc(adminData.uid).set(adminData);
    console.log('✅ Admin user created');

    // Sample regular user data
    const userData = {
      id: 'sample-user-uid',
      email: 'user@example.com',
      displayName: 'Sample User',
      role: 'user',
      personalLibrary: {
        bookmarkedPrayers: []
      },
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString()
    };

    // Create user document
    await db.collection('users').doc(userData.id).set(userData);
    console.log('✅ Sample user created');

    // Create sample prayer categories if they don't exist
    const categoriesData = [
      {
        title: 'Morning Prayers',
        description: 'Start your day with these uplifting prayers',
        icon: '🌅',
        order: 1,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        title: 'Evening Prayers',
        description: 'End your day with gratitude and reflection',
        icon: '🌙',
        order: 2,
        isActive: true,
        createdAt: new Date().toISOString()
      },
      {
        title: 'Healing Prayers',
        description: 'Prayers for physical and spiritual healing',
        icon: '🙏',
        order: 3,
        isActive: true,
        createdAt: new Date().toISOString()
      }
    ];

    // Generate clean IDs for categories
    const categories = categoriesData.map(cat => ({
      ...cat,
      id: generateCategoryDocumentId(cat.title)
    }));

    for (const category of categories) {
      await db.collection('prayerCategories').doc(category.id).set(category);
      console.log(`✅ Category '${category.title}' created with ID: ${category.id}`);
    }

    // Create sample prayers with clean IDs
    const prayersData = [
      {
        title: 'Morning Gratitude Prayer',
        content: 'Dear Lord, thank you for this new day. Fill my heart with gratitude and guide my steps throughout this day. Amen.',
        categoryTitle: 'Morning Prayers',
        tags: ['gratitude', 'morning', 'guidance'],
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: adminData.uid
      },
      {
        title: 'Evening Peace Prayer',
        content: 'Heavenly Father, as this day comes to an end, grant me peace in my heart and rest for my soul. Thank you for your blessings. Amen.',
        categoryTitle: 'Evening Prayers',
        tags: ['peace', 'evening', 'rest'],
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: adminData.uid
      },
      {
        title: 'Prayer for Healing and Strength',
        content: 'Lord Jesus, you are the great healer. Touch those who are suffering and grant them strength, comfort, and healing according to your will. Amen.',
        categoryTitle: 'Healing Prayers',
        tags: ['healing', 'strength', 'comfort'],
        isActive: true,
        createdAt: new Date().toISOString(),
        createdBy: adminData.uid
      }
    ];

    // Generate clean IDs for prayers and map category IDs
    const prayers = prayersData.map(prayer => {
      const categoryId = generateCategoryDocumentId(prayer.categoryTitle);
      const prayerId = generatePrayerDocumentId(prayer.title, prayer.categoryTitle);
      
      return {
        ...prayer,
        id: prayerId,
        category: categoryId, // Use 'category' to match the existing data structure
        categoryId: categoryId // Keep categoryId for backward compatibility if needed
      };
    });

    for (const prayer of prayers) {
      await db.collection('prayers').doc(prayer.id).set(prayer);
      console.log(`✅ Prayer '${prayer.title}' created with ID: ${prayer.id}`);
    }

    // Create sample verse of the day
    const today = new Date().toISOString().split('T')[0];
    const verseData = {
      date: today,
      verse: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, to give you hope and a future.',
      reference: 'Jeremiah 29:11',
      reflection: 'God has wonderful plans for each of us. Trust in His timing and His ways.',
      isActive: true,
      createdAt: new Date().toISOString(),
      createdBy: adminData.uid
    };

    await db.collection('versesOfTheDay').doc(today).set(verseData);
    console.log('✅ Verse of the day created');

    console.log('\n🎉 All collections repopulated successfully!');
    console.log('\n📝 Next steps:');
    console.log('1. Update the admin UID in this script with your actual Firebase Auth UID');
    console.log('2. Make sure your Firebase Auth user exists');
    console.log('3. Test the CMS login and admin functionality');
    
  } catch (error) {
    console.error('❌ Error repopulating collections:', error);
  } finally {
    process.exit(0);
  }
}

// Run the repopulation
repopulateCollections();