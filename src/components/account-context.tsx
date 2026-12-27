import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
const AccountContext=createContext<{user:User|null;loading:boolean}>({user:null,loading:true});
export function AccountProvider({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);const router=useRouter();const qc=useQueryClient();useEffect(()=>{let active=true;void supabase.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user??null);setLoading(false)}});const {data}=supabase.auth.onAuthStateChange((event,session)=>{if(active){setUser(session?.user??null);setLoading(false)}if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)){void router.invalidate();if(event!=='SIGNED_OUT')void qc.invalidateQueries();}});return()=>{active=false;data.subscription.unsubscribe()}},[router,qc]);return <AccountContext.Provider value={{user,loading}}>{children}</AccountContext.Provider>}
export const useAccount=()=>useContext(AccountContext);
