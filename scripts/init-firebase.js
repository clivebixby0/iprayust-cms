const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, collection, addDoc } = require('firebase/firestore');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');

const firebaseConfig = {
  apiKey: "AIzaSyCJ_mI74aKePbU4EIwLQ71RSjyd_PswG0Y",
  authDomain: "iprayust.firebaseapp.com",
  projectId: "iprayust",
  storageBucket: "iprayust.firebasestorage.app",
  messagingSenderId: "621299528420",
  appId: "1:621299528420:web:849b274eea4ca211a432f1",
  measurementId: "G-E9JB73KM1N"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function initializeFirebase() {
  try {
    console.log('Initializing Firebase collections...');
    console.log('\n⚠️  IMPORTANT: Make sure you have set up admin permissions first!');
    console.log('If you get permission errors, follow these steps:');
    console.log('1. Temporarily update Firestore rules to allow writes');
    console.log('2. Run this script');
    console.log('3. Restore the original security rules');
    console.log('\nTemporary rules for initialization:');
    console.log('rules_version = \'2\';');
    console.log('service cloud.firestore {');
    console.log('  match /databases/{database}/documents {');
    console.log('    match /{document=**} {');
    console.log('      allow read, write: if true;');
    console.log('    }');
    console.log('  }');
    console.log('}');
    console.log('\nPress Ctrl+C to cancel, or wait 5 seconds to continue...');
    
    // Wait 5 seconds to give user time to read
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Create sample prayer categories
    const categories = [
      {
        title: 'Morning Prayers',
        description: 'Prayers to start your day with God',
        icon: '🌅',
        order: 1
      },
      {
        title: 'Evening Prayers',
        description: 'Prayers to end your day in gratitude',
        icon: '🌙',
        order: 2
      },
      {
        title: 'Novenas',
        description: 'Nine-day prayer devotions',
        icon: '📿',
        order: 3
      },
      {
        title: 'Rosary',
        description: 'Marian prayers and meditations',
        icon: '🌹',
        order: 4
      }
    ];

    console.log('Creating prayer categories...');
    for (const category of categories) {
      await addDoc(collection(db, 'prayerCategories'), category);
      console.log(`Created category: ${category.title}`);
    }

    // Create sample prayers
    const prayers = [
      {
        title: 'Morning Offering',
        content: 'O Jesus, through the Immaculate Heart of Mary, I offer You my prayers, works, joys, and sufferings of this day for all the intentions of Your Sacred Heart, in union with the Holy Sacrifice of the Mass throughout the world, in reparation for my sins, for the intentions of all my relatives and friends, and in particular for the intentions of the Holy Father. Amen.',
        category: 'Morning Prayers',
        description: 'A traditional morning prayer to offer the day to God',
        tags: ['morning', 'offering', 'daily'],
        order: 1
      },
      {
        title: 'Evening Prayer',
        content: 'Lord, thank You for this day. Forgive me for my failures and help me to forgive others. Protect my family and friends through the night. Give me rest and prepare me for tomorrow. In Jesus name, Amen.',
        category: 'Evening Prayers',
        description: 'A simple evening prayer of gratitude and protection',
        tags: ['evening', 'gratitude', 'protection'],
        order: 1
      }
    ];

    console.log('Creating sample prayers...');
    for (const prayer of prayers) {
      await addDoc(collection(db, 'prayers'), prayer);
      console.log(`Created prayer: ${prayer.title}`);
    }

    // Create sample verse of the day
    const verses = [
      {
        date: new Date().toISOString().split('T')[0], // Today's date
        verse: 'For I know the plans I have for you, declares the Lord, plans for welfare and not for evil, to give you a future and a hope.',
        reference: 'Jeremiah 29:11',
        reflection: 'God has a perfect plan for each of our lives. Even in difficult times, we can trust that He is working all things together for our good.'
      }
    ];

    console.log('Creating verses of the day...');
    for (const verse of verses) {
      await addDoc(collection(db, 'versesOfTheDay'), verse);
      console.log(`Created verse: ${verse.reference}`);
    }

    console.log('\n✅ Firebase initialization completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('1. Create an admin user by registering through the CMS interface');
    console.log('2. Or manually add your user ID to the admins collection');
    console.log('\n🔧 To add yourself as admin manually:');
    console.log('1. Register/login to get your user ID');
    console.log('2. Go to Firebase Console > Firestore');
    console.log('3. Create "admins" collection');
    console.log('4. Add document with your user ID as document ID');
    console.log('5. Add fields: uid, email, role: "admin", createdAt: timestamp');
    
  } catch (error) {
    console.error('Error initializing Firebase:', error);
  }
}

// Run the initialization
initializeFirebase();