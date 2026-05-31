/**
 * telemetrySDK.js
 * 
 * Self-contained, framework-agnostic browser telemetry collection module for EDUPLUS.
 * Captures user interactions invisibly and batches them for high-efficiency uploads.
 */

export class TelemetrySDK {
  constructor({ sessionId, userId, apiUrl, batchIntervalMs = 5000, maxBatchSize = 100 }) {
    this.sessionId = sessionId;
    this.userId = userId;
    this.apiUrl = apiUrl || 'http://localhost:8000';
    this.batchIntervalMs = batchIntervalMs;
    this.maxBatchSize = maxBatchSize;

    // Core telemetry state
    this.eventQueue = [];
    this.flushTimer = null;
    this.lastEventTime = null;

    // Listeners state (for clean removal on stop)
    this.listeners = {};
    
    // Idle tracking state
    this.idleTimer = null;
    this.isIdle = false;
    this.idleThresholdMs = 30000;

    // Scroll throttle state
    this.lastScrollTime = 0;
    this.scrollThrottleMs = 200;

    console.log(`[TelemetrySDK] Initialized for session=${this.sessionId}, user=${this.userId}`);
  }

  /**
   * Tracks an interaction event and queues it for submission.
   */
  track(eventType, metadata = {}) {
    if (!this.sessionId) {
      // Guard: No-op if no active session
      return;
    }

    const now = Date.now();
    const timeDeltaMs = this.lastEventTime ? now - this.lastEventTime : null;
    this.lastEventTime = now;

    const event = {
      session_id: this.sessionId,
      event_type: eventType,
      event_timestamp: new Date().toISOString(),
      payload: { ...metadata },
      page_y_offset: Math.round(window.scrollY),
      element_id: metadata.elementId || null,
      time_delta_ms: timeDeltaMs
    };

    // Clean up elementId from payload to avoid duplication
    if (event.payload.elementId) {
      delete event.payload.elementId;
    }

    this.eventQueue.push(event);
    console.log(`[TelemetrySDK] Tracked event: "${eventType}"`, event);

    // Flush immediately if buffer is full
    if (this.eventQueue.length >= this.maxBatchSize) {
      console.log('[TelemetrySDK] Buffer size threshold reached. Flushing immediately...');
      this.flush();
    }
  }

  /**
   * Submits queued events to the backend telemetry batch endpoint.
   */
  async flush() {
    if (this.eventQueue.length === 0) return;

    // Capture snapshot of active queue and clear buffer
    const snapshot = [...this.eventQueue];
    this.eventQueue = [];

    console.log(`[TelemetrySDK] Flushing batch of ${snapshot.length} events...`);

    try {
      // Fetch dynamic apiClient or fallback to standard fetch if apiClient isn't fully loaded
      const response = await fetch(`${this.apiUrl}/api/v1/telemetry/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ events: snapshot })
      });

      if (!response.ok) {
        throw new Error(`Server returned status code ${response.status}`);
      }

      console.log('[TelemetrySDK] Telemetry batch successfully ingested.');
    } catch (error) {
      console.warn('[TelemetrySDK] Batch submission failed. Retrying in next interval.', error);
      // Prepend snapshot back to event queue for retry
      this.eventQueue = [...snapshot, ...this.eventQueue];
    }
  }

  /**
   * Activates periodic background event flushing and tab exit flushes.
   */
  startAutoFlush() {
    this.stopAutoFlush();

    // 1. Periodic flush interval
    this.flushTimer = setInterval(() => this.flush(), this.batchIntervalMs);

    // 2. Tab switched/hidden flush (saves data when user switches tabs)
    this.listeners.visibilityFlush = () => {
      if (document.visibilityState === 'hidden') {
        console.log('[TelemetrySDK] Tab hidden. Flushing pending events...');
        this.flush();
      }
    };
    document.addEventListener('visibilitychange', this.listeners.visibilityFlush);

    // 3. Tab exit / closure flush using Beacon API
    this.listeners.unloadFlush = () => {
      if (this.eventQueue.length === 0) return;
      
      const payload = JSON.stringify({ events: this.eventQueue });
      const blob = new Blob([payload], { type: 'application/json' });
      const success = navigator.sendBeacon(`${this.apiUrl}/api/v1/telemetry/batch`, blob);
      
      console.log(`[TelemetrySDK] Beacon exit flush triggered. Status success: ${success}`);
    };
    window.addEventListener('beforeunload', this.listeners.unloadFlush);

    console.log('[TelemetrySDK] Auto-flush pipelines activated.');
  }

  stopAutoFlush() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    if (this.listeners.visibilityFlush) {
      document.removeEventListener('visibilitychange', this.listeners.visibilityFlush);
      delete this.listeners.visibilityFlush;
    }

    if (this.listeners.unloadFlush) {
      window.removeEventListener('beforeunload', this.listeners.unloadFlush);
      delete this.listeners.unloadFlush;
    }
  }

  /**
   * Deactivates all tracking triggers and flushes remaining events.
   */
  stop() {
    console.log('[TelemetrySDK] Stopping SDK session tracking...');
    this.stopAutoFlush();
    
    // Remove scroll depth trackers
    if (this.listeners.scrollTracker) {
      window.removeEventListener('scroll', this.listeners.scrollTracker);
      delete this.listeners.scrollTracker;
    }

    // Remove tab switch trackers
    if (this.listeners.visibilityTracker) {
      document.removeEventListener('visibilitychange', this.listeners.visibilityTracker);
      delete this.listeners.visibilityTracker;
    }

    // Remove idle trackers
    if (this.listeners.idleTracker) {
      ['mousemove', 'keydown', 'scroll', 'click'].forEach(evt => {
        window.removeEventListener(evt, this.listeners.idleTracker);
      });
      delete this.listeners.idleTracker;
    }
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }

    // Final synchronous-like flush
    this.flush();
  }

  /**
   * Attaches scroll listener to capture user scroll depth %.
   */
  trackScrollDepth() {
    if (this.listeners.scrollTracker) return;

    this.listeners.scrollTracker = () => {
      const now = Date.now();
      if (now - this.lastScrollTime < this.scrollThrottleMs) return;
      this.lastScrollTime = now;

      const scrollY = window.scrollY || window.pageYOffset;
      const documentHeight = document.documentElement.scrollHeight;
      const windowHeight = window.innerHeight;
      const maxScrollY = documentHeight - windowHeight;

      if (maxScrollY > 0) {
        const scrollPercent = Math.min(100, Math.max(0, Math.round((scrollY / maxScrollY) * 100)));
        // Throttle tracking scroll depths in steps of 10% to prevent flooding the backend
        if (scrollPercent % 10 === 0) {
          this.track('scroll', { scrollPercent });
        }
      }
    };

    window.addEventListener('scroll', this.listeners.scrollTracker);
    console.log('[TelemetrySDK] Scroll depth tracker attached.');
  }

  /**
   * Tracks user viewport reading speeds for learning classification.
   * Returns a handle containing a .finish() hook to resolve the calculation on scroll-past/viewport-exit.
   */
  trackReadingVelocity(wordCount) {
    const startTime = Date.now();
    console.log(`[TelemetrySDK] Initiated reading velocity timer for ${wordCount} words.`);

    return {
      finish: () => {
        const elapsedMs = Date.now() - startTime;
        if (elapsedMs < 1000) {
          // Guard: Avoid tracking hyper-fast skips or layout adjustments
          return;
        }

        const minutes = elapsedMs / 60000;
        const wpm = Math.round(wordCount / minutes);
        
        console.log(`[TelemetrySDK] Finished block reading. WPM: ${wpm} (Duration: ${elapsedMs}ms)`);
        this.track('scroll', {
          wpm,
          wordCount,
          durationMs: elapsedMs
        });
      }
    };
  }

  /**
   * Registers listeners to capture tab switches (focus shifts).
   */
  trackTabSwitch() {
    if (this.listeners.visibilityTracker) return;

    this.listeners.visibilityTracker = () => {
      if (document.hidden) {
        this.track('focus_lost', { reason: 'tab_switched' });
      } else {
        this.track('focus_gained', { reason: 'tab_returned' });
      }
    };

    document.addEventListener('visibilitychange', this.listeners.visibilityTracker);
    console.log('[TelemetrySDK] Tab focus/visibility tracking attached.');
  }

  /**
   * Tracks idle time / user absence.
   */
  trackIdle(idleThresholdMs = 30000) {
    this.idleThresholdMs = idleThresholdMs;

    const resetIdleTimer = () => {
      if (this.isIdle) {
        this.isIdle = false;
        this.track('focus_gained', { reason: 'activity_resumed_from_idle' });
      }

      if (this.idleTimer) clearTimeout(this.idleTimer);
      
      this.idleTimer = setTimeout(() => {
        this.isIdle = true;
        this.track('idle', { idleDurationMs: this.idleThresholdMs });
      }, this.idleThresholdMs);
    };

    this.listeners.idleTracker = resetIdleTimer;

    // Track standard interaction patterns
    ['mousemove', 'keydown', 'scroll', 'click'].forEach(evt => {
      window.addEventListener(evt, resetIdleTimer);
    });

    resetIdleTimer();
    console.log(`[TelemetrySDK] Idle monitoring attached with threshold = ${this.idleThresholdMs}ms`);
  }
}
