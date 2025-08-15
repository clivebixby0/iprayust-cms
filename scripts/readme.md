# Database Repopulation Script

This script repopulates the deleted `admin` and `users` collections in your Firestore database.

## Prerequisites

1. **Firebase Service Account Key**: ✅ Already available as `servicekey.json` in the root directory

## Setup

1. Install dependencies:
   ```bash
   cd scripts
   npm install
   ```

2. **Important**: Update the admin UID in `repopulate-collections.js`:
   - Replace `'your-admin-uid-here'` with your actual Firebase Auth UID
   - You can find your UID in Firebase Console → Authentication → Users

## Usage

```bash
npm run repopulate
```

Or directly:

```bash
node repopulate-collections.js
```

## What this script creates:

### Admin Collection
- Creates an admin user document with your UID
- Allows you to access the CMS as an administrator

### Users Collection
- Creates a sample user document for testing

### Sample Data (Optional)
- Prayer categories (Morning, Evening, Healing prayers)
- Sample prayers for each category
- Today's verse of the day

## Security Note

- The script uses the existing `servicekey.json` with Firebase Admin SDK elevated privileges
- Only run this script in a secure environment
- Ensure the service key file is properly secured

## Troubleshooting

- Make sure your Firebase project ID is correct (`iprayust`)
- Ensure your service account key has the necessary permissions
- Verify that your Firebase Auth user exists before running the script