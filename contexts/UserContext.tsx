import { createContext, ReactNode, useState } from "react";
import { account } from "@/lib/appwrite";
import { ID } from "appwrite";

type User = {
    name: string;
    email:string;
    cellNo: string;
};

type UserContextType = {
    user: User | null;
    login: (email: string, password: string) => Promise<void>;
    signUp: (name: string, email: string, cellNo: string, password:string)=> Promise<void>;
    logOut: ()=> void;
};

export const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: {children:ReactNode}){
    const [user, setUser] = useState<User | null>(null);

    async function login(email:string, password: string){
        try{
            await account.createEmailPasswordSession(email, password);
            const response = await account.get();
            setUser({
                name: response.name,
                email: response.email,
                cellNo: '',
            });
        }catch(error){
            console.log(error);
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
        <UserContext.Provider value={{user, login, signUp, logOut}}>
            {children}
        </UserContext.Provider>
    )

}

