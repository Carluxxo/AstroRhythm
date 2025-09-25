// src/config/supabaseConfig.ts

import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  EXPO_PUBLIC_SUPABASE_URL, 
  EXPO_PUBLIC_SUPABASE_ANON_KEY
} from '@env';

// Verifica se as variáveis de ambiente estão definidas
if (!EXPO_PUBLIC_SUPABASE_URL || !EXPO_PUBLIC_SUPABASE_ANON_KEY) {
  console.warn('As variáveis de ambiente do Supabase não estão definidas corretamente');
}

// Cliente principal do Supabase (para operações de usuário)
export const supabase = createClient(
  EXPO_PUBLIC_SUPABASE_URL!,
  EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      storage: AsyncStorage, // Armazena a sessão no AsyncStorage
      autoRefreshToken: true, // Renova o token automaticamente quando expira
      persistSession: true, // Mantém a sessão salva no dispositivo
      detectSessionInUrl: false, // Ignora a URL, essencial para mobile
    },
  }
);

