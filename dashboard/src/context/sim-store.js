import { createContext } from 'react';

export const SimContext = createContext(null);

// Same buffer size as the original implementation.
export const MAX_TICKS = 300;

export const initialState = {
  ticks: [],
  currentTick: null,
  connected: false,
  reconnecting: false,
  replayMode: false,
  // Frontend-only bookkeeping (no backend change):
  status: 'connecting',     // connecting | live | reconnecting
  lastUpdateAt: null,        // ms timestamp of the last tick received
  connectedAt: null,
  reconnectAttempts: 0,
  messagesReceived: 0,
};

export function reducer(state, action) {
  switch (action.type) {
    case 'LOAD_HISTORY': {
      const ticks = (action.payload ?? []).slice(-MAX_TICKS);
      return {
        ...state,
        ticks,
        currentTick: ticks[ticks.length - 1] || null,
        lastUpdateAt: ticks.length ? Date.now() : state.lastUpdateAt,
        messagesReceived: state.messagesReceived + 1,
      };
    }
    case 'NEW_TICK': {
      const ticks = [...state.ticks, action.payload].slice(-MAX_TICKS);
      return {
        ...state,
        ticks,
        currentTick: action.payload,
        replayMode: action.payload?.replay === true,
        lastUpdateAt: Date.now(),
        messagesReceived: state.messagesReceived + 1,
      };
    }
    case 'SET_CONNECTED':
      return {
        ...state,
        connected: action.payload,
        reconnecting: false,
        status: action.payload ? 'live' : 'reconnecting',
        connectedAt: action.payload ? Date.now() : state.connectedAt,
        reconnectAttempts: action.payload ? 0 : state.reconnectAttempts,
      };
    case 'SET_RECONNECTING':
      return {
        ...state,
        reconnecting: true,
        connected: false,
        status: 'reconnecting',
        reconnectAttempts: state.reconnectAttempts + 1,
      };
    case 'REPLAY_END':
      return { ...state, replayMode: false };
    default:
      return state;
  }
}
