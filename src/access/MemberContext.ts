import { createContext, useContext } from 'react';

export interface MemberSession {
  uid: string;
  email: string;
  displayName: string | null;
  busy: boolean;
  error: string;
  logout: () => void;
}
export const MemberContext = createContext<MemberSession | null>(null);
export const useMember = () => useContext(MemberContext);
