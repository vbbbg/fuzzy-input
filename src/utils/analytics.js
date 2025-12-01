const GA_ENDPOINT = 'https://www.google-analytics.com/mp/collect';
const MEASUREMENT_ID = 'G-DRLKFJZKPG'; // TODO: Replace with your Measurement ID
const API_SECRET = '-87QCukxSICcq_7DxvYoxQ'; // TODO: Replace with your API Secret
const DEFAULT_ENGAGEMENT_TIME_MSEC = 100;
const SESSION_EXPIRATION_IN_MIN = 30;

/**
 * Returns the current session ID, creating a new one if necessary.
 * @returns {Promise<string>}
 */
async function getOrCreateSessionId() {
  let { sessionData } = await chrome.storage.session.get('sessionData');
  const currentTimeInMs = Date.now();

  if (sessionData && sessionData.timestamp) {
    const durationInMin = (currentTimeInMs - sessionData.timestamp) / 60000;
    if (durationInMin > SESSION_EXPIRATION_IN_MIN) {
      // Session expired, create new one
      sessionData = null;
    } else {
      // Update timestamp to keep session alive
      sessionData.timestamp = currentTimeInMs;
      await chrome.storage.session.set({ sessionData });
    }
  }

  if (!sessionData) {
    sessionData = {
      session_id: currentTimeInMs.toString(),
      timestamp: currentTimeInMs.toString(),
    };
    await chrome.storage.session.set({ sessionData });
  }

  return sessionData.session_id;
}

/**
 * Returns a unique client ID for this user.
 * @returns {Promise<string>}
 */
async function getOrCreateClientId() {
  let { clientId } = await chrome.storage.local.get('clientId');
  if (!clientId) {
    clientId = self.crypto.randomUUID();
    await chrome.storage.local.set({ clientId });
  }
  return clientId;
}

/**
 * Sends an event to Google Analytics.
 * @param {string} eventName - The name of the event.
 * @param {Object} params - Additional parameters for the event.
 */
export async function sendEvent(eventName, params = {}) {
  // Check if credentials are set
  if (MEASUREMENT_ID === 'YOUR_MEASUREMENT_ID' || API_SECRET === 'YOUR_API_SECRET') {
    console.warn('Google Analytics credentials not set.');
    return;
  }

  const clientId = await getOrCreateClientId();
  const sessionId = await getOrCreateSessionId();

  const debug = true; // Set to true to validate events

  const url = `${GA_ENDPOINT}?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`;
  const body = JSON.stringify({
    client_id: clientId,
    events: [
      {
        name: eventName,
        params: {
          session_id: sessionId,
          engagement_time_msec: DEFAULT_ENGAGEMENT_TIME_MSEC,
          debug_mode: debug ? 1 : undefined,
          ...params,
        },
      },
    ],
  });

  console.log(`[GA4] Sending event: ${eventName}`, { url, body: JSON.parse(body) });

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: body,
    });
    console.log(`[GA4] Response: ${response.status} ${response.statusText}`);
    if (!response.ok) {
      const text = await response.text();
      console.error('[GA4] Error response:', text);
    }
  } catch (e) {
    console.error('[GA4] Request failed', e);
  }
}
