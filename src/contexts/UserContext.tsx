import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../services/supabaseClient';

interface UserContextType {
  isPremium: boolean | null; // null means loading/pre-unknown
  checkPremiumStatus: () => Promise<void>;
  loading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const [isPremium, setIsPremium] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const checkPremiumStatus = async () => {
    try {
      setLoading(true);
      
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        // Not authenticated, default to non-premium
        setIsPremium(false);
        return;
      }
      
      // Fetch user profile from the profiles table
      const { data, error } = await supabase
        .from('profiles')
        .select('is_premium')
        .eq('id', session.user.id)
        .maybeSingle(); // Use maybeSingle to handle case where user doesn't exist

      if (error) {
        console.error('Error fetching user premium status:', error);
        // Default to non-premium on error
        setIsPremium(false);
        return;
      }
      
      // If no profile exists, try to create one with default values
      // This means the user exists in auth but not in profiles table
      if (data === null) {
        // Attempt to create a default profile with is_premium: false initially
        // The premium status should ideally be set via Supabase dashboard/RLS policies
        const { error: insertError } = await supabase
          .from('profiles')
          .insert([{
            id: session.user.id,
            username: session.user.email?.split('@')[0] || session.user.id, // Use part of email or user ID as username
            email: session.user.email || null,
            is_premium: false // Default to false; you can update this manually in the database
          }]);

        if (insertError) {
          console.error('Error creating default profile:', insertError);
          setIsPremium(false);
        } else {
          setIsPremium(false); // After successful creation, default is still non-premium
        }
      } else {
        const isPremiumResult = data?.is_premium ?? false; // Use nullish coalescing to handle undefined explicitly
        setIsPremium(isPremiumResult);
      }
    } catch (error) {
      console.error('Unexpected error in checkPremiumStatus:', error);
      setIsPremium(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkPremiumStatus();
    
    // Set up auth state listener to update premium status when user logs in/out
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        checkPremiumStatus();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <UserContext.Provider value={{ isPremium, checkPremiumStatus, loading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};