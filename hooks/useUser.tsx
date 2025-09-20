import { useContext } from "react";
import { UserContext } from "@/contexts/UserContext";

export function useUser(){
    const context = useContext(UserContext);

    if(!context){
        throw new Error("userUser must beused within a UserProvider");
    }
    return context
}




