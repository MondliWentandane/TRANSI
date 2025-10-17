import { createContext, ReactNode, useState, useEffect } from "react";
import { account } from "@/lib/appwrite";
import { ID, Models } from "appwrite";

type User = {
    id: string;
    name: string;
    email:string;
    cellNo: string;
};

type UserContextType = {
    user: User | null;
    login: (email: string, password: string) => Promise<void>;
    signUp: (name: string, email: string, cellNo: string, password:string)=> Promise<void>;
    logOut: ()=> void;
    loading: boolean;
};

export const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: {children:ReactNode}){
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const checkCurrentSession = async () => {
        try {
            setLoading(true);
            const session = await account.getSession('current');

            if(session){
                const userData = await account.get();
                setUser({
                    id: userData.$id,
                    name: userData.name,
                    email: userData.email,
                    cellNo: userData.phone || '',
                });
            }
        } catch (error) {
            console.log('No active session:', error);
            setUser(null);
        } finally{
            setLoading(false);
        }
    };

    useEffect(() => {
      checkCurrentSession();
    }, []);

    async function login(email:string, password: string){
        try{

            try {
                await account.deleteSession('current');
            } catch (error) {
                
            }

            await account.createEmailPasswordSession(email, password);
            const response = await account.get();
            setUser({
                id: response.$id,
                name: response.name,
                email: response.email,
                cellNo: response.phone || '',
            });
        }catch(error){
            console.log('Login error:',error);
            throw error;
        }
    }

    async function signUp(name: string,email: string,cellNo: string, password:string){
        try{
            await account.create(ID.unique(), email, password, name);
            await login(email, password)
        }catch(error){
            console.log(error);
            throw error;
        }
    }
    async function logOut(){
        try {
            await account.deleteSession('current');
            setUser(null)
        } catch (error) {
            console.log("Logout error", error)
            throw error;
        }
}

    return(
        <UserContext.Provider value={{user, login, signUp, logOut, loading}}>
            {children}
        </UserContext.Provider>
    )

}

