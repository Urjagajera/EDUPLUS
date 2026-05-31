/**
 * AuthContext.jsx
 * 
 * Manages global student/educator authentication state, active session, and JWT lifecycle.
 * Implements advanced XSS-mitigation tokens architecture.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient, { setAccessToken, setAuthCallbacks } from '../utils/apiClient';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Sync memory access token to apiClient reference on state change
  useEffect(() => {
    setAccessToken(accessToken);
  }, [accessToken]);

  // Perform token refresh operation using localStorage refresh token
  const refreshAccessToken = useCallback(async () => {
    const refreshToken = localStorage.getItem('eduplus_refresh_token');
    if (!refreshToken) return null;

    try {
      console.log('[AuthContext] Attempting background access token refresh...');
      // Note: Call fetch directly or bypass auth headers to avoid interceptor recursion loop
      const response = await apiClient.post('/api/v1/auth/refresh', {
        refresh_token: refreshToken
      }, {
        _retry: true // Skip interceptor checks for this request
      });

      const newAccessToken = response.data.access_token;
      setAccessTokenState(newAccessToken);
      setIsAuthenticated(true);
      console.log('[AuthContext] Access token successfully refreshed.');
      return newAccessToken;
    } catch (error) {
      console.error('[AuthContext] Token refresh failed.', error);
      logout();
      return null;
    }
  }, []);

  // Standard Logout: clear local storage and clean memory registers
  const logout = useCallback(() => {
    console.log('[AuthContext] Logging user out, clearing persistent sessions...');
    localStorage.removeItem('eduplus_refresh_token');
    setAccessTokenState(null);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  // Set callbacks inside theApiClient to handle auto-logout or auto-refresh
  useEffect(() => {
    setAuthCallbacks(refreshAccessToken, logout);
  }, [refreshAccessToken, logout]);

  // Login: authenticate with URL search parameters (FastAPI standard OAuth2 form inputs)
  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('username', email);
      params.append('password', password);

      console.log('[AuthContext] Authenticating credentials...');
      const response = await apiClient.post('/api/v1/auth/login', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const { access_token, refresh_token } = response.data;

      // Security: Keep access token in memory, store refresh token persistently
      setAccessTokenState(access_token);
      localStorage.setItem('eduplus_refresh_token', refresh_token);
      setIsAuthenticated(true);

      // Fetch user context
      const meResponse = await apiClient.get('/api/v1/auth/me');
      setUser(meResponse.data);
      console.log('[AuthContext] Login completed successfully.', meResponse.data);
      return meResponse.data;
    } catch (error) {
      console.error('[AuthContext] Authentication failed.', error);
      logout();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh token on initial mount to recover previous sessions
  useEffect(() => {
    const initializeAuth = async () => {
      const hasRefreshToken = localStorage.getItem('eduplus_refresh_token');
      if (hasRefreshToken) {
        try {
          const token = await refreshAccessToken();
          if (token) {
            const meResponse = await apiClient.get('/api/v1/auth/me');
            setUser(meResponse.data);
            setIsAuthenticated(true);
          }
        } catch (error) {
          console.error('[AuthContext] Automatic session recovery failed.', error);
          logout();
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, [refreshAccessToken, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refreshAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
