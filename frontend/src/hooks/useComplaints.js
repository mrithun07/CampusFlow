import { useContext } from 'react';
import { ComplaintContext } from '../context/ComplaintContextDef';

export function useComplaints() {
  const ctx = useContext(ComplaintContext);
  if (!ctx) throw new Error('useComplaints must be used within ComplaintProvider');
  return ctx;
}
