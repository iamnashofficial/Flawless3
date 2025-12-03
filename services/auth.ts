import { supabase } from './supabaseClient';

// Sign Up
export const signUp = async (email: string, password: string) => {
  return await supabase.auth.signUp({ email, password });
};

// Sign In
export const signIn = async (email: string, password: string) => {
  return await supabase.auth.signInWithPassword({ email, password });
};

// Sign Out
export const signOut = async () => {
  return await supabase.auth.signOut();
};
