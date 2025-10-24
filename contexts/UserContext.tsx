import { createContext, ReactNode, useState, useEffect } from "react";
import { account } from "@/lib/appwrite";
import { ID, Models } from "appwrite";

type UserRole = 'passenger' | 'driver';

type User = {
    id: string;
    name: string;
    email: string;
    cellNo: string;
    role: UserRole;
    isDriverApproved: boolean;
    vehicleInfo?: {
        type: string;
        number: string;
        capacity: number;
    };
};

type UserContextType = {
    user: User | null;
    login: (email: string, password: string) => Promise<void>;
    signUp: (name: string, email: string, cellNo: string, password: string, role?: UserRole) => Promise<void>;
    signUpAsDriver: (name: string, email: string, cellNo: string, password: string, vehicleInfo: { type: string; number: string; capacity: number }) => Promise<void>;
    logOut: () => Promise<void>;
    switchRole: (role: UserRole) => void;
    updateUser: (updates: Partial<User>) => void;
    loading: boolean;
};

export const UserContext = createContext<UserContextType | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // ✅ NEW: Get user role from preferences or default to passenger
    const getUserRoleFromStorage = (): UserRole => {
        // In a real app, you might store this in AsyncStorage or get from backend
        return 'passenger'; // Default role
    };

    // ✅ UPDATED: Auto-approve all drivers for testing
    const checkDriverApproval = (userId: string): boolean => {
        // ✅ TEMPORARY: Auto-approve all drivers for testing
        return true; // Changed from false to true
    };

    const checkCurrentSession = async () => {
        try {
            setLoading(true);
            const session = await account.getSession('current');

            if (session) {
                const userData = await account.get();
                const userRole = getUserRoleFromStorage();
                const isDriverApproved = checkDriverApproval(userData.$id);
                
                setUser({
                    id: userData.$id,
                    name: userData.name,
                    email: userData.email,
                    cellNo: userData.phone || '',
                    role: userRole,
                    isDriverApproved: isDriverApproved,
                    // Vehicle info would be fetched from your database in a real app
                });
            }
        } catch (error) {
            console.log('No active session:', error);
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        checkCurrentSession();
    }, []);

    async function login(email: string, password: string) {
        try {
            // Clear any existing session first
            try {
                await account.deleteSession('current');
            } catch (error) {
                // Session might not exist, that's fine
            }

            await account.createEmailPasswordSession(email, password);
            const response = await account.get();
            const userRole = getUserRoleFromStorage();
            const isDriverApproved = checkDriverApproval(response.$id);

            setUser({
                id: response.$id,
                name: response.name,
                email: response.email,
                cellNo: response.phone || '',
                role: userRole,
                isDriverApproved: isDriverApproved,
            });
        } catch (error) {
            console.log('Login error:', error);
            throw error;
        }
    }

    // ✅ UPDATED: Sign up with optional role parameter
    async function signUp(name: string, email: string, cellNo: string, password: string, role: UserRole = 'passenger') {
        try {
            await account.create(ID.unique(), email, password, name);
            
            // In a real app, you would save the role and cellNo to your database here
            // For now, we'll just login and set the basic user info
            await login(email, password);
            
            // Update user with cellNo and role after login
            setUser(prev => prev ? {
                ...prev,
                cellNo,
                role,
                isDriverApproved: role === 'driver' ? true : true, // ✅ UPDATED: Drivers are now auto-approved
            } : prev);
            
        } catch (error) {
            console.log('Signup error:', error);
            throw error;
        }
    }

    // ✅ UPDATED: Special signup for drivers with vehicle info
    async function signUpAsDriver(name: string, email: string, cellNo: string, password: string, vehicleInfo: { type: string; number: string; capacity: number }) {
        try {
            await account.create(ID.unique(), email, password, name);
            await login(email, password);
            
            // In a real app, you would save driver-specific info to your database
            // For now, we'll set the user as a driver (auto-approved)
            setUser(prev => prev ? {
                ...prev,
                cellNo,
                role: 'driver',
                isDriverApproved: true, // ✅ UPDATED: Drivers are now auto-approved
                vehicleInfo: vehicleInfo,
            } : prev);
            
        } catch (error) {
            console.log('Driver signup error:', error);
            throw error;
        }
    }

    // ✅ NEW: Switch between passenger and driver roles
    async function switchRole(role: UserRole) {
        if (!user) return;

        // ✅ UPDATED: No need to check approval since all drivers are auto-approved
        setUser(prev => prev ? { ...prev, role } : null);
        
        // In a real app, you might save this preference to storage
        console.log(`Switched to ${role} mode`);
    }

    // ✅ NEW: Update user information
    async function updateUser(updates: Partial<User>) {
        setUser(prev => prev ? { ...prev, ...updates } : null);
        
        // In a real app, you would also update this in your database
    }

    async function logOut() {
        try {
            await account.deleteSession('current');
            setUser(null);
        } catch (error) {
            console.log("Logout error", error);
            throw error;
        }
    }

    const contextValue: UserContextType = {
        user,
        login,
        signUp,
        signUpAsDriver,
        logOut,
        switchRole,
        updateUser,
        loading,
    };

    return (
        <UserContext.Provider value={contextValue}>
            {children}
        </UserContext.Provider>
    );
}