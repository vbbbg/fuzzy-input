import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import firebaseConfig from './config';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export const SyncManager = {
  /**
   * Sync user data to Firestore
   * @param {string} userId - User ID
   * @param {Object} data - Data to sync (snippetGroups, enabledSites)
   */
  async syncUserData(userId, data) {
    try {
      const userDocRef = doc(db, 'users', userId, 'data', 'snippets');
      await setDoc(
        userDocRef,
        {
          snippetGroups: data.snippetGroups || [],
          enabledSites: data.enabledSites || {},
          lastSynced: Date.now(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (error) {
      console.error('Sync error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Get user data from Firestore
   * @param {string} userId - User ID
   */
  async getUserData(userId) {
    try {
      const userDocRef = doc(db, 'users', userId, 'data', 'snippets');
      const docSnap = await getDoc(userDocRef);

      if (docSnap.exists()) {
        return {
          success: true,
          data: docSnap.data(),
        };
      } else {
        return {
          success: true,
          data: null, // No data yet
        };
      }
    } catch (error) {
      console.error('Get data error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Migrate local data to Firestore (one-time)
   * @param {string} userId - User ID
   */
  async migrateLocalData(userId) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['snippetGroups'], async (result) => {
        const localData = {
          snippetGroups: result.snippetGroups || [],
          enabledSites: {},
        };

        // Get all enabled sites from local storage
        chrome.storage.local.get(null, async (allData) => {
          for (const [key, value] of Object.entries(allData)) {
            if (
              key !== 'snippetGroups' &&
              key !== 'proStatus' &&
              key !== 'proLicense' &&
              typeof value === 'object' &&
              value.enabled !== undefined
            ) {
              localData.enabledSites[key] = value;
            }
          }

          const result = await this.syncUserData(userId, localData);
          resolve(result);
        });
      });
    });
  },

  /**
   * Get Pro status from Firestore
   * @param {string} userId - User ID
   */
  async getProStatus(userId) {
    try {
      const subDocRef = doc(db, 'users', userId, 'subscription', 'status');
      const docSnap = await getDoc(subDocRef);

      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          success: true,
          isPro: data.status === 'pro',
          licenseKey: data.licenseKey,
          activatedAt: data.activatedAt,
        };
      } else {
        return {
          success: true,
          isPro: false,
        };
      }
    } catch (error) {
      console.error('Get Pro status error:', error);
      return { success: false, error: error.message };
    }
  },

  /**
   * Update Pro status in Firestore
   * @param {string} userId - User ID
   * @param {Object} proData - Pro subscription data
   */
  async updateProStatus(userId, proData) {
    try {
      const subDocRef = doc(db, 'users', userId, 'subscription', 'status');
      await setDoc(
        subDocRef,
        {
          status: proData.isPro ? 'pro' : 'free',
          licenseKey: proData.licenseKey || null,
          activatedAt: proData.activatedAt || Date.now(),
          lastUpdated: Date.now(),
        },
        { merge: true }
      );
      return { success: true };
    } catch (error) {
      console.error('Update Pro status error:', error);
      return { success: false, error: error.message };
    }
  },
};

export { db };
