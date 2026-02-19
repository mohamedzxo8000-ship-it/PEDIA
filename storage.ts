
import { AppState } from './types';

const DB_NAME = 'PhysioClinicDB';
const STORE_NAME = 'AppStateStore';
const DB_VERSION = 1;
const STATE_KEY = 'current_app_state';

export const saveToIndexedDB = async (state: AppState): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = (event: any) => {
        const db = event.target.result;
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        // استخدام استراتيجية "مسح ثم إضافة" لضمان عدم تداخل الحالات المعقدة
        const putRequest = store.put(state, STATE_KEY);

        putRequest.onsuccess = () => {
          db.close();
          resolve();
        };
        putRequest.onerror = () => {
          console.error("IndexedDB Put Error:", putRequest.error);
          reject(putRequest.error);
        };
      };

      request.onerror = (e) => {
        console.error("IndexedDB Open Error:", e);
        reject(request.error);
      };
    } catch (err) {
      console.error("Critical Storage Error:", err);
      reject(err);
    }
  });
};

export const loadFromIndexedDB = async (): Promise<AppState | null> => {
  return new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = (event: any) => {
        const db = event.target.result;
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const getRequest = store.get(STATE_KEY);

        getRequest.onsuccess = () => {
          db.close();
          resolve(getRequest.result || null);
        };
        getRequest.onerror = () => reject(getRequest.error);
      };

      request.onerror = () => reject(request.error);
    } catch (err) {
      reject(err);
    }
  });
};
