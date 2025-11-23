const API_BASE = 'https://test-api.creem.io/v1';
const PRODUCT_ID = 'prod_6uc4QJOnec34zPLZI2Uerb'; // Extracted from the checkout URL

export const LicenseManager = {
  async activate(licenseKey) {
    try {
      // Creem uses /licenses/activate to activate a license key
      const response = await fetch(`${API_BASE}/licenses/activate`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'x-api-key': 'creem_test_1KCN9FMDoYlXpOhaw3Ttod',
        },
        body: JSON.stringify({
          key: licenseKey,
          instance_name: 'Fuzzy Input Extension',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Activation failed');
      }

      if (data.status === 'active') {
        // Creem returns { status: "active", instance: {...}, ... }
        await this.saveLicense(licenseKey, data);
        return { success: true, data };
      } else {
        return { success: false, error: 'License activation failed' };
      }
    } catch (error) {
      console.error('License activation error:', error);
      return { success: false, error: error.message };
    }
  },

  async validate() {
    // Ideally, we should validate against the API periodically.
    const stored = await this.getLicense();
    if (!stored || !stored.key) return false;
    return true;
  },

  async deactivate() {
    // Creem doesn't have a specific "deactivate" endpoint for client-side use in the same way
    // usually we just clear the local storage.
    await this.clearLicense();
    return { success: true };
  },

  async saveLicense(key, meta) {
    return new Promise((resolve) => {
      chrome.storage.local.set(
        {
          proLicense: {
            key,
            meta,
            activatedAt: Date.now(),
          },
          proStatus: true, // Simple flag for easy checking
        },
        resolve
      );
    });
  },

  async getLicense() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['proLicense'], (result) => {
        resolve(result.proLicense || null);
      });
    });
  },

  async isPro() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['proStatus'], (result) => {
        resolve(!!result.proStatus);
      });
    });
  },

  async clearLicense() {
    return new Promise((resolve) => {
      chrome.storage.local.remove(['proLicense', 'proStatus'], resolve);
    });
  },
};
