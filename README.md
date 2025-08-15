# iPrayUST CMS

A Content Management System for the iPrayUST mobile application, built with Next.js, TypeScript, and Firebase.

## Features

- **Prayer Management**: Create, edit, and organize prayers with categories and tags
- **Category Management**: Manage prayer categories with icons and descriptions
- **Verse of the Day**: Schedule and manage daily Bible verses with reflections
- **User Management**: View user statistics and manage user accounts
- **Firebase Integration**: Real-time data synchronization with the mobile app
- **Responsive Design**: Modern UI built with Tailwind CSS

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Firebase project with Firestore enabled

## Setup Instructions

1. **Clone and Install Dependencies**
   ```bash
   cd CMSiPrayUST
   npm install
   ```

2. **Firebase Configuration**
   The Firebase configuration is already set up in `lib/firebase.ts` with the iPrayUST project credentials.

3. **Firebase Authentication Setup**
   - Go to Firebase Console > Authentication
   - Enable Email/Password authentication
   - Create admin users manually
   - Add admin UIDs to an `admins` collection in Firestore for role-based access

4. **Firestore Security Rules**
   Update your Firestore security rules to allow admin access:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Public read access for prayers, categories, and verses
       match /{document=**} {
         read: if true;
         write: if request.auth != null && 
                exists(/databases/$(database)/documents/admins/$(request.auth.uid));
       }
     }
   }
   ```

5. **Set Up Admin Permissions**
   After logging into the CMS, you'll see an "Admin Setup" section at the top.
   Click "Grant Admin Permissions" to add yourself to the admins collection.
   
   Alternatively, you can manually add admin permissions:
   - Go to Firebase Console > Firestore
   - Create an "admins" collection
   - Add a document with your user UID as the document ID
   - Add fields: `uid`, `email`, `role: "admin"`, `createdAt: timestamp`

6. **Initialize Firebase Collections (Optional)**
   You have two options to populate your Firestore database with sample data:

   ### Option A: Web-based Initialization (Recommended)
   1. First, set up admin permissions using the "Admin Setup" section in the CMS
   2. Use the "Sample Data Initialization" section in the CMS to create sample data
   3. Click "Check Existing Data" to see what's already in your database
   4. Click "Initialize Sample Data" to create sample categories, prayers, and verses

   ### Option B: Command-line Script
   ```bash
   npm run init-firebase
   ```

   **Important:** The command-line script requires temporarily updating your Firestore security rules to allow writes. The web-based approach is recommended as it works with your existing admin permissions.

7. **Run Development Server**
   ```bash
   npm run dev
   ```

8. **Access the CMS**
   Open [http://localhost:3000](http://localhost:3000) and sign in with your admin credentials.

## Data Structure

The CMS manages the following Firestore collections:

- `prayerCategories`: Prayer category definitions
- `prayers`: Individual prayers with content and metadata
- `versesOfTheDay`: Daily Bible verses with reflections
- `users`: User profiles and bookmarks
- `admins`: Admin user permissions

## Deployment

### Vercel (Recommended)
1. Connect your repository to Vercel
2. Deploy automatically on push to main branch

### Firebase Hosting
1. Install Firebase CLI: `npm install -g firebase-tools`
2. Build the project: `npm run build`
3. Deploy: `firebase deploy`

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Deployment**: Vercel or Firebase Hosting

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

This project is part of the iPrayUST application suite.