import { useContext } from 'react';
import { SimContext } from '../context/sim-store';

export const useSim = () => useContext(SimContext);
