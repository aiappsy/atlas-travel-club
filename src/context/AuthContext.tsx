'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserProfile, MembershipTier, BookingRecord } from '@/lib/types';
import { auth, googleProvider, db } from '@/lib/firebase';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export const PRIVATE_PREVIEW_SEARCH_LIMIT = 20;
export const INSTITUTIONAL_PREVIEW_SEARCH_LIMIT = 100;

interface AuthContextType {
  user: UserProfile | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  isMember: boolean;
  isPreview: boolean;
  canViewWholesaleRates: boolean;
  previewSearchesRemaining: number;
  isDemoMode: boolean;
  toggleDemoMode: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (e: string, p: string) => Promise<void>;
  signUpWithEmail: (
    e: string,
    p: string,
    name: string,
    options?: { previewType?: 'private' | 'institutional'; organizationName?: string }
  ) => Promise<void>;
  acceptCugTerms: () => Promise<void>;
  consumePreviewSearch: () => Promise<boolean>;
  logout: () => Promise<void>;
  upgradeTier: (tier: MembershipTier) => Promise<void>;
  addBooking: (booking: Omit<BookingRecord, 'id' | 'createdAt'>) => Promise<void>;
  bookings: BookingRecord[];
}

const DEFAULT_USER: UserProfile = {
  uid: 'demo-vip-member-777',
  email: 'vip.member@hotelclub.com',
  displayName: 'Alex Harrison',
  memberId: 'HC-9824-VIP',
  role: 'vip',
  tier: 'gold',
  membershipStatus: 'active',
  validUntil: 'Dec 31, 2026',
  lifetimeSavings: 1480,
  totalBookings: 6,
  createdAt: '2025-01-15',
};

export const DEMO_BOOKINGS: BookingRecord[] = [
  {
    id: 'bk-7492',
    hotelId: 'hotel-arts-barcelona',
    hotelName: 'Hotel Arts Barcelona (The Ritz-Carlton)',
    hotelCity: 'Barcelona',
    hotelImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    roomName: 'Club Level Executive Sea View Suite',
    checkInDate: '2026-11-12',
    checkOutDate: '2026-11-16',
    nights: 4,
    totalMemberPaid: 1840,
    totalSaved: 680,
    status: 'confirmed',
    confirmationCode: 'ATLAS-BCN-84920',
    createdAt: '2026-10-10',
  },
];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [bookings, setBookings] = useState<BookingRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('atlas_member_bookings');
        if (stored) return JSON.parse(stored);
      } catch (e) {
        // ignore
      }
    }
    return DEMO_BOOKINGS;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('atlas_member_bookings', JSON.stringify(bookings));
      } catch (e) {
        // ignore
      }
    }
  }, [bookings]);

  useEffect(() => {
    // Listen to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          // Fetch from Firestore
          const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
          if (userDoc.exists()) {
            setUser(userDoc.data() as UserProfile);
          } else {
            // New user registration defaults to No-Expiry Free Preview Account (CUG-compliant)
            const newUser: UserProfile = {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || 'Preview Member',
              photoURL: fbUser.photoURL || undefined,
              memberId: `ATLAS-${Math.floor(1000 + Math.random() * 9000)}-PRV`,
              role: 'member',
              tier: 'free',
              membershipStatus: 'preview',
              previewType: 'private',
              previewSearchesRemaining: PRIVATE_PREVIEW_SEARCH_LIMIT,
              previewSearchLimit: PRIVATE_PREVIEW_SEARCH_LIMIT,
              validUntil: 'No Expiry (Preview)',
              lifetimeSavings: 0,
              totalBookings: 0,
              createdAt: new Date().toISOString().split('T')[0],
            };
            await setDoc(doc(db, 'users', fbUser.uid), newUser);
            setUser(newUser);
          }
        } catch (e) {
          console.warn('Firestore fallback to local state:', e);
          // Retain state
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.warn('Google sign in simulated:', err);
      // Demo fallback
      setUser(DEFAULT_USER);
    } finally {
      setLoading(false);
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
      console.warn('Email sign in simulated fallback:', err);
      setUser({
        ...DEFAULT_USER,
        email,
      });
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    name: string,
    options?: { previewType?: 'private' | 'institutional'; organizationName?: string }
  ) => {
    const previewType = options?.previewType || 'private';
    const searchLimit =
      previewType === 'institutional'
        ? INSTITUTIONAL_PREVIEW_SEARCH_LIMIT
        : PRIVATE_PREVIEW_SEARCH_LIMIT;
    const nowIso = new Date().toISOString();

    const buildPreviewProfile = (uid: string): UserProfile => ({
      uid,
      email,
      displayName: name,
      memberId: `ATLAS-${Math.floor(1000 + Math.random() * 9000)}-${previewType === 'institutional' ? 'B2B' : 'PRV'}`,
      role: previewType === 'institutional' ? 'partner' : 'member',
      tier: 'free',
      membershipStatus: 'preview',
      previewType,
      previewSearchesRemaining: searchLimit,
      previewSearchLimit: searchLimit,
      cugAcceptedAt: nowIso,
      organizationName: options?.organizationName?.trim() || undefined,
      validUntil: 'No Expiry (Preview)',
      lifetimeSavings: 0,
      totalBookings: 0,
      createdAt: nowIso.split('T')[0],
    });

    try {
      setLoading(true);
      const res = await createUserWithEmailAndPassword(auth, email, pass);
      const newUser = buildPreviewProfile(res.user.uid);
      try {
        await setDoc(doc(db, 'users', res.user.uid), newUser);
      } catch (e) {
        // ignore firestore offline write error
      }
      setUser(newUser);
    } catch (err) {
      console.warn('Sign up fallback to local preview state:', err);
      setUser(buildPreviewProfile(`local-preview-${Date.now()}`));
    } finally {
      setLoading(false);
    }
  };

  const acceptCugTerms = async () => {
    if (!user) return;
    const nowIso = new Date().toISOString();
    const updated: UserProfile = { ...user, cugAcceptedAt: nowIso };
    setUser(updated);
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), { cugAcceptedAt: nowIso });
      } catch (e) {
        // ignore
      }
    }
  };

  const consumePreviewSearch = async (): Promise<boolean> => {
    if (!user) return false;
    if (user.membershipStatus === 'active') return true;
    if (user.membershipStatus !== 'preview') return false;

    const current = user.previewSearchesRemaining ?? PRIVATE_PREVIEW_SEARCH_LIMIT;
    if (current <= 0) return false;

    const nextRemaining = current - 1;
    setUser({ ...user, previewSearchesRemaining: nextRemaining });
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          previewSearchesRemaining: nextRemaining,
        });
      } catch (e) {
        // ignore
      }
    }
    return true;
  };

  const logout = async () => {
    try {
      await fbSignOut(auth);
    } catch (err) {
      // ignore
    }
    setUser(null);
  };

  const upgradeTier = async (newTier: MembershipTier) => {
    if (!user) return;
    const updated: UserProfile = {
      ...user,
      tier: newTier,
      membershipStatus: 'active',
      role: newTier === 'platinum' || newTier === 'gold' ? 'vip' : 'member',
    };
    setUser(updated);
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          tier: newTier,
          membershipStatus: 'active',
        });
      } catch (e) {
        // ignore
      }
    }
  };

  const addBooking = async (bookingData: Omit<BookingRecord, 'id' | 'createdAt'>) => {
    const newRecord: BookingRecord = {
      ...bookingData,
      id: `bk-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setBookings((prev) => [newRecord, ...prev]);
    if (user) {
      const updatedUser: UserProfile = {
        ...user,
        lifetimeSavings: user.lifetimeSavings + bookingData.totalSaved,
        totalBookings: user.totalBookings + 1,
      };
      setUser(updatedUser);
    }
  };

  const toggleDemoMode = () => {
    setIsDemoMode((prev) => {
      const next = !prev;
      if (next) {
        setUser(DEFAULT_USER);
      } else {
        setUser(null);
      }
      return next;
    });
  };

  const isMember = user !== null && user.membershipStatus === 'active';
  const isPreview = user !== null && user.membershipStatus === 'preview';
  const canViewWholesaleRates = isMember || isPreview;
  const previewSearchesRemaining =
    user?.membershipStatus === 'preview'
      ? (user.previewSearchesRemaining ?? PRIVATE_PREVIEW_SEARCH_LIMIT)
      : 0;

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        isMember,
        isPreview,
        canViewWholesaleRates,
        previewSearchesRemaining,
        isDemoMode,
        toggleDemoMode,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        acceptCugTerms,
        consumePreviewSearch,
        logout,
        upgradeTier,
        addBooking,
        bookings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
