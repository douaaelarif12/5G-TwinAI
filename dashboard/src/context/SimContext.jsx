import { useReducer } from 'react';
import { SimContext, initialState, reducer } from './sim-store';

export function SimProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return <SimContext.Provider value={{ state, dispatch }}>{children}</SimContext.Provider>;
}
