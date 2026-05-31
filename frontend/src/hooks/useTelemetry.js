/**
 * useTelemetry.js
 * 
 * Custom React hook coordinating standard React component lifecycles with the TelemetrySDK.
 * Safely handles dynamic session starts and automatic background tracking events.
 */
import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { TelemetrySDK } from '../utils/telemetrySDK';

export function useTelemetry(sessionId = null) {
  const { user } = useAuth();
  const sdkRef = useRef(null);

  // Guard: Memoize the SDK instance using a useRef to ensure it persists across re-renders
  if (!sdkRef.current) {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    sdkRef.current = new TelemetrySDK({
      sessionId: sessionId,
      userId: user?.id || null,
      apiUrl: apiUrl,
      batchIntervalMs: 5000,
      maxBatchSize: 100
    });
  }

  // Effect: Update SDK sessionId dynamically when received after async REST calls
  useEffect(() => {
    if (sessionId && sdkRef.current) {
      sdkRef.current.sessionId = sessionId;
      console.log(`[useTelemetry] TelemetrySDK session bound dynamically: ${sessionId}`);
    }
  }, [sessionId]);

  // Effect: Update SDK userId dynamically when user registers or logs in
  useEffect(() => {
    if (user?.id && sdkRef.current) {
      sdkRef.current.userId = user.id;
    }
  }, [user]);

  // Effect: Start background collection triggers on mount and release completely on unmount
  useEffect(() => {
    const sdk = sdkRef.current;
    if (sdk) {
      sdk.startAutoFlush();
      
      // Bind standard interaction collection modules
      sdk.trackScrollDepth();
      sdk.trackTabSwitch();
      sdk.trackIdle(30000); // 30 second threshold for inactivity
    }

    return () => {
      if (sdk) {
        console.log('[useTelemetry] Clean-up trigger. Halting telemetry timers.');
        sdk.stop();
      }
    };
  }, []);

  /**
   * Directly emits a telemetry event.
   */
  const trackEvent = (type, metadata = {}) => {
    if (sdkRef.current) {
      sdkRef.current.track(type, metadata);
    }
  };

  /**
   * Convenient helper that binds standard interaction listeners to a React ref.
   */
  const trackElement = (ref, eventType = 'click') => {
    useEffect(() => {
      const element = ref?.current;
      if (!element) return;

      const clickHandler = () => {
        const elementId = element.id || element.getAttribute('data-telemetry-id') || 'anonymous-element';
        trackEvent(eventType, {
          elementId,
          text: element.innerText?.substring(0, 50) || ''
        });
      };

      element.addEventListener('click', clickHandler);
      return () => {
        element.removeEventListener('click', clickHandler);
      };
    }, [ref, eventType]);
  };

  return {
    sdk: sdkRef.current,
    trackEvent,
    trackElement
  };
}
