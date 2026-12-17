import { useContext } from 'react';
import { ToastContext } from '../components/feedback/toast-context';
export const useToast = () => useContext(ToastContext);
