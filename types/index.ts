export interface Prayer {
  id: string;
  title: string;
  content: string;
  category: string;
  description?: string;
  tags?: string[];
  order?: number;
  isSuggested?: boolean;
  image?: string;
}

export interface PrayerCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  order?: number;
  prayers?: Prayer[];
}

export interface VerseOfTheDay {
  id: string;
  date: string; // YYYY-MM-DD format
  verse: string;
  reference: string;
  reflection?: string;
}

export interface User {
  id: string;
  email: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  studentNumber?: string;
  role?: 'user' | 'admin';
  isActive?: boolean;
  isGuest?: boolean;
  bookmarks?: string[];
  preferences?: {
    notifications?: boolean;
    theme?: string;
    language?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface Admin {
  uid: string;
  email: string;
  role: 'admin' | 'super_admin';
  createdAt: Date;
}