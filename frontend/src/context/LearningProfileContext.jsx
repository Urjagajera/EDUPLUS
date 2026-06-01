/**
 * LearningProfileContext.jsx
 * 
 * Global React context and useReducer state manager coordinating standard learning profile
 * parameters, background polling, and model-reclassification requests.
 */
import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import apiClient from '../utils/apiClient';

const LearningProfileContext = createContext();

const initialState = {
  profile: null,
  isLoading: false,
  lastFetched: null,
  adaptationEnabled: true
};

function profileReducer(state, action) {
  switch (action.type) {
    case 'SET_PROFILE':
      return {
        ...state,
        profile: action.payload,
        isLoading: false,
        lastFetched: Date.now()
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload
      };
    case 'TOGGLE_ADAPTATION':
      return {
        ...state,
        adaptationEnabled: !state.adaptationEnabled
      };
    case 'CLEAR_PROFILE':
      return {
        ...state,
        profile: null,
        lastFetched: null,
        isLoading: false
      };
    default:
      return state;
  }
}

export const LearningProfileProvider = ({ children }) => {
  const [state, dispatch] = useReducer(profileReducer, initialState);
  const { user, isAuthenticated } = useAuth();
  const lastRequestTime = useRef(0);

  // 1. Fetch user learning profile from API
  const fetchProfile = useCallback(async (userId) => {
    if (!userId) return;
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      console.log(`[LearningProfileContext] Fetching learning profile for user=${userId}...`);
      const response = await apiClient.get(`/api/v1/ml/profile/${userId}`);
      dispatch({ type: 'SET_PROFILE', payload: response.data });
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log(`[LearningProfileContext] Profile not found (unclassified user).`);
        dispatch({ type: 'SET_PROFILE', payload: null });
      } else {
        console.error('[LearningProfileContext] Fetching learning profile failed:', error);
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
  }, []);

  // 2. Trigger ML model prediction reclassification
  const requestReclassification = useCallback(async () => {
    if (!user?.id) return;
    const now = Date.now();
    // 30-second ref-based debounce gate
    if (now - lastRequestTime.current < 30000) {
      const waitSeconds = Math.ceil((30000 - (now - lastRequestTime.current)) / 1000);
      console.warn(`[LearningProfileContext] Reclassification request debounced. Wait ${waitSeconds}s.`);
      return { debounced: true, waitSeconds };
    }
    lastRequestTime.current = now;

    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      console.log(`[LearningProfileContext] Triggering style reclassification for user=${user.id}...`);
      const response = await apiClient.post('/api/v1/ml/predict_style', { user_id: user.id });
      dispatch({ type: 'SET_PROFILE', payload: response.data });
      console.log(`[LearningProfileContext] Style reclassified: "${response.data.classified_style}"`);
      return response.data;
    } catch (error) {
      console.error('[LearningProfileContext] Reclassification failed:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  }, [user]);

  // 3. Toggle adaptation layout triggers
  const toggleAdaptation = useCallback(() => {
    dispatch({ type: 'TOGGLE_ADAPTATION' });
  }, []);

  // 4. Polling loop: query learning profile every 60 seconds if authenticated
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      dispatch({ type: 'CLEAR_PROFILE' });
      return;
    }

    // Initial load
    fetchProfile(user.id);

    // Register 60s background polling interval
    const intervalId = setInterval(() => {
      fetchProfile(user.id);
    }, 60000);

    return () => {
      console.log('[LearningProfileContext] Halting profile background polling.');
      clearInterval(intervalId);
    };
  }, [isAuthenticated, user, fetchProfile]);

  return (
    <LearningProfileContext.Provider
      value={{
        profile: state.profile,
        isLoading: state.isLoading,
        lastFetched: state.lastFetched,
        adaptationEnabled: state.adaptationEnabled,
        fetchProfile,
        requestReclassification,
        toggleAdaptation
      }}
    >
      {children}
    </LearningProfileContext.Provider>
  );
};

export const useLearningProfile = () => {
  const context = useContext(LearningProfileContext);
  if (!context) {
    throw new Error('useLearningProfile must be used within a LearningProfileProvider');
  }
  return context;
};
