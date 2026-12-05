// Lightweight Socket.IO-compatible local event bus with BroadcastChannel cross-tab sync

class MockSocket {
  constructor() {
    this.listeners = new Map();
    this.connected = false;
    this.channel = typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('exam_portal_live_events')
      : null;

    if (this.channel) {
      this.channel.onmessage = (event) => {
        const { eventName, payload } = event.data || {};
        if (eventName) {
          this._dispatchLocal(eventName, payload);
        }
      };
    }
  }

  connect() {
    if (!this.connected) {
      this.connected = true;
      setTimeout(() => {
        this._dispatchLocal('connect');
      }, 20);
    }
    return this;
  }

  disconnect() {
    if (this.connected) {
      this.connected = false;
      this._dispatchLocal('disconnect');
    }
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
  }

  off(eventName, handler) {
    if (!this.listeners.has(eventName)) return;
    if (handler) {
      this.listeners.get(eventName).delete(handler);
    } else {
      this.listeners.delete(eventName);
    }
  }

  emit(eventName, payload) {
    // Handle room join/leave as no-ops on client, and broadcast real events
    if (
      eventName === 'join:student_room' ||
      eventName === 'join:exam_monitoring' ||
      eventName === 'leave:exam_monitoring'
    ) {
      return;
    }
    this._dispatchLocal(eventName, payload);
    if (this.channel) {
      try {
        this.channel.postMessage({ eventName, payload });
      } catch {
        // Ignore non-cloneable payload issues
      }
    }
  }

  serverBroadcast(eventName, payload) {
    this._dispatchLocal(eventName, payload);
    if (this.channel) {
      try {
        this.channel.postMessage({ eventName, payload });
      } catch {
        // Ignore non-cloneable payload issues
      }
    }
  }

  _dispatchLocal(eventName, payload) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;
    handlers.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`MockSocket handler error for ${eventName}:`, err);
      }
    });
  }
}

export const mockSocket = new MockSocket();
