import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Store, Customer } from '../types';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  store: Store | null;
  customer: Customer | null;
  userType: 'store' | 'customer' | null;
  loading: boolean;
  signUp: (email: string, password: string, storeName: string, phone: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshStore: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [userType, setUserType] = useState<'store' | 'customer' | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserData = async (userId: string) => {
    try {
      console.log('🔍 Carregando dados do usuário:', userId);

      const [storeResult, customerResult] = await Promise.all([
        supabase.from('stores').select('*').eq('owner_id', userId).limit(1),
        supabase.from('customers').select('*').eq('user_id', userId).limit(1)
      ]);

      console.log('📊 Resultado Store:', storeResult);
      console.log('📊 Resultado Customer:', customerResult);

      if (storeResult.error) {
        console.error('❌ Erro ao buscar store:', storeResult.error);
      }

      if (customerResult.error) {
        console.error('❌ Erro ao buscar customer:', customerResult.error);
      }

      const storeData = storeResult.data?.[0];
      const customerData = customerResult.data?.[0];

      if (storeData) {
        console.log('✅ Store encontrada:', storeData);
        setStore(storeData);
        setCustomer(null);
        setUserType('store');
      } else if (customerData) {
        console.log('✅ Customer encontrado:', customerData);
        setCustomer(customerData);
        setStore(null);
        setUserType('customer');
      } else {
        console.warn('⚠️ Nenhuma store ou customer encontrado para o usuário:', userId);
        console.log('🔧 Tentando criar store automaticamente...');

        try {
          const { data: userData } = await supabase.auth.getUser();
          const userEmail = userData?.user?.email || 'unknown';

          const { data: newStore, error: createError } = await supabase
            .from('stores')
            .insert({
              owner_id: userId,
              name: `Loja de ${userEmail.split('@')[0]}`,
              phone: '',
            })
            .select()
            .single();

          if (createError) {
            console.error('❌ Erro ao criar store:', createError);

            if (createError.code === '23505') {
              console.log('🔄 Store já existe, tentando buscar novamente...');
              const { data: existingStore } = await supabase
                .from('stores')
                .select('*')
                .eq('owner_id', userId)
                .limit(1)
                .single();

              if (existingStore) {
                setStore(existingStore);
                setCustomer(null);
                setUserType('store');
                return;
              }
            }

            setStore(null);
            setCustomer(null);
            setUserType(null);
          } else {
            console.log('✅ Store criada automaticamente:', newStore);
            setStore(newStore);
            setCustomer(null);
            setUserType('store');
          }
        } catch (autoCreateError) {
          console.error('❌ Erro ao criar store automaticamente:', autoCreateError);
          setStore(null);
          setCustomer(null);
          setUserType(null);
        }
      }
    } catch (error) {
      console.error('❌ Error loading user data:', error);
      setStore(null);
      setCustomer(null);
      setUserType(null);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;

        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadUserData(session.user.id);
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      (async () => {
        try {
          setSession(session);
          setUser(session?.user ?? null);
          if (session?.user) {
            await loadUserData(session.user.id);
          } else {
            setStore(null);
            setCustomer(null);
            setUserType(null);
          }
        } catch (error) {
          console.error('Error in auth state change:', error);
        }
      })();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, storeName: string, phone: string) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Falha ao criar usuário');

    const { error: storeError } = await supabase.from('stores').insert({
      owner_id: authData.user.id,
      name: storeName,
      phone,
    });

    if (storeError) throw storeError;

    await loadUserData(authData.user.id);
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error signing out:', error);
      }
    } finally {
      setUser(null);
      setSession(null);
      setStore(null);
      setCustomer(null);
      setUserType(null);
    }
  };

  const refreshStore = async () => {
    if (user) {
      await loadUserData(user.id);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, store, customer, userType, loading, signUp, signIn, signOut, refreshStore }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
