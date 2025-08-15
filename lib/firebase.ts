import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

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
export const db = getFirestore(app);
export const auth = getAuth(app);