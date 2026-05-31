/**
 * apiClient.js
 * 
 * Secure Axios instance configured for API communication with EDUPLUS backend.
 * 
 * SECURITY ARCHITECTURE (XSS / CSRF mitigation):
 * - Short-lived Access Token: Maintained purely in local JavaScript memory (React state).
 *   Storing this in localStorage or cookies without HttpOnly exposes it to XSS token theft.
 * - Long-lived Refresh Token: Kept in localStorage and sent strictly to the /auth/refresh endpoint.
 *   This isolated lifecycle ensures that even in an XSS compromise, the exposure surface is limited.
 */
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Memory cache for active access token
let accessToken = null;
let refreshCallback = null;
let logoutCallback = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const setAuthCallbacks = (refreshCb, logoutCb) => {
  refreshCallback = refreshCb;
  logoutCallback = logoutCb;
};

// Request Interceptor: Inject active memory access token into Authorization header
apiClient.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Queue and lock to handle concurrent requests failing with 401 during token refresh
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Response Interceptor: Auto-refresh expired access tokens transparently on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Guard: Trigger refresh if status is 401 and request has not already retried
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue parallel requests until token refresh completes
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        if (!refreshCallback) {
          throw new Error('Token refresh callback not registered');
        }

        const newToken = await refreshCallback();
        if (newToken) {
          setAccessToken(newToken);
          processQueue(null, newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
        throw new Error('Refresh failed to retrieve token');
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        if (logoutCallback) {
          logoutCallback();
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
