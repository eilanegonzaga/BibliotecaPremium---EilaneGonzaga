export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Chapter {
  id: string;
  title: string;
  content: string; // HTML or Text paragraphs separated by double newlines
}

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  synopsis?: string;
  coverUrl: string;
  price: number;
  category: string;
  chapters: Chapter[];
  rating: number;
  reviewsCount: number;
  isFeatured: boolean;
  isbn?: string;
  pagesCount: number;
  publisher?: string;
  createdAt: string;
}

export interface Purchase {
  id: string;
  userId: string;
  bookId: string;
  amount: number;
  status: 'completed' | 'pending' | 'failed';
  paymentMethod: 'pix' | 'credit_card';
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  bookId: string;
  chapterIndex: number;
  progressPercent: number;
  note?: string;
  createdAt: string;
}

export interface ReadingProgress {
  id: string; // userId + '_' + bookId
  userId: string;
  bookId: string;
  chapterIndex: number;
  progressPercent: number;
  scrollPosition?: number;
  status: 'quero_ler' | 'lendo' | 'lido';
  lastReadAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

export interface Favorite {
  id: string; // userId + '_' + bookId
  userId: string;
  bookId: string;
  createdAt: string;
}

export interface Review {
  id: string;
  bookId: string;
  userName: string;
  userPhoto?: string;
  rating: number;
  text: string;
  createdAt: string;
}
