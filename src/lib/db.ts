import Dexie, { type Table } from 'dexie';

export interface Book {
  id?: number;
  title: string;
  author: string;
  cover?: Blob;
  data: ArrayBuffer; // The EPUB file itself
  addedAt: Date;
  lastRead?: Date;
  progress: number; // percentage
  currentLocation?: string; // epubjs location
  bookmarks?: string[]; // Array of CFIs
}

export interface Translation {
  id?: number;
  originalText: string;
  translatedText: string;
  language: string;
  createdAt: Date;
}

export class GenzDatabase extends Dexie {
  books!: Table<Book>;
  translations!: Table<Translation>;

  constructor() {
    super('GenzDatabase');
    this.version(2).stores({
      books: '++id, title, author, addedAt',
      translations: '++id, originalText, language'
    });
  }
}

export const db = new GenzDatabase();
