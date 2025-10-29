import { createContext, ReactNode, useState, useEffect } from "react";
import { account } from "@/lib/appwrite";
import { ID, Models } from "appwrite";
import AsyncStorage from '@react-native-async-storage/async-storage';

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

// ✅ UPDATED: AsyncStorage keys for persisting user data
const USER_ROLE_KEY = 'user_role';
const USER_DATA_KEY = 'user_data';
const VEHICLE_INFO_KEY = 'vehicle_info';

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // ✅ UPDATED: Get user role from AsyncStorage with user-specific key
    const getUserRoleFromStorage = async (userId: string): Promise<UserRole> => {
        try {
            const key = `${USER_ROLE_KEY}_${userId}`;
            const savedRole = await AsyncStorage.getItem(key);
            console.log('🔍 Getting role from storage for user:', userId, 'Role:', savedRole);
            return (savedRole as UserRole) || 'passenger';
        } catch (error) {
            console.log('Error getting user role from storage:', error);
            return 'passenger';
        }
    };

    // ✅ UPDATED: Get vehicle info from AsyncStorage
    const getVehicleInfoFromStorage = async (userId: string): Promise<any> => {
        try {
            const key = `${VEHICLE_INFO_KEY}_${userId}`;
            const savedVehicleInfo = await AsyncStorage.getItem(key);
            return savedVehicleInfo ? JSON.parse(savedVehicleInfo) : undefined;
        } catch (error) {
            console.log('Error getting vehicle info from storage:', error);
            return undefined;
        }
    };

    // ✅ UPDATED: Save user role to AsyncStorage with user-specific key
    const saveUserRoleToStorage = async (userId: string, role: UserRole) => {
        try {
            const key = `${USER_ROLE_KEY}_${userId}`;
            await AsyncStorage.setItem(key, role);
            console.log('💾 Saving role to storage for user:', userId, 'Role:', role);
        } catch (error) {
            console.log('Error saving user role to storage:', error);
        }
    };

    // ✅ UPDATED: Save vehicle info to AsyncStorage
    const saveVehicleInfoToStorage = async (userId: string, vehicleInfo: any) => {
        try {
            const key = `${VEHICLE_INFO_KEY}_${userId}`;
            await AsyncStorage.setItem(key, JSON.stringify(vehicleInfo));
            console.log('💾 Saving vehicle info to storage for user:', userId, 'Info:', vehicleInfo);
        } catch (error) {
            console.log('Error saving vehicle info to storage:', error);
        }
    };

    // ✅ UPDATED: Save user data to AsyncStorage
    const saveUserDataToStorage = async (userData: User) => {
        try {
            await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
            console.log('💾 Saving user data to storage:', userData.id);
        } catch (error) {
            console.log('Error saving user data to storage:', error);
        }
    };

    // ✅ UPDATED: Get user data from AsyncStorage
    const getUserDataFromStorage = async (): Promise<User | null> => {
        try {
            const userData = await AsyncStorage.getItem(USER_DATA_KEY);
            return userData ? JSON.parse(userData) : null;
        } catch (error) {
            console.log('Error getting user data from storage:', error);
            return null;
        }
    };

    // ✅ UPDATED: Auto-approve all drivers for testing
    const checkDriverApproval = (userId: string): boolean => {
        return true; // Auto-approve all drivers
    };

    const checkCurrentSession = async () => {
        try {
            setLoading(true);
            const session = await account.getSession('current');

            if (session) {
                const userData = await account.get();
                const savedUserData = await getUserDataFromStorage();
                const userRole = await getUserRoleFromStorage(userData.$id);
                const vehicleInfo = await getVehicleInfoFromStorage(userData.$id);
                const isDriverApproved = checkDriverApproval(userData.$id);
                
                console.log('🔄 Session check - User ID:', userData.$id, 'Role from storage:', userRole, 'Vehicle Info:', vehicleInfo);
                
                // Use saved user data if available and matches current user
                if (savedUserData && savedUserData.id === userData.$id) {
                    console.log('✅ Using saved user data');
                    setUser(savedUserData);
                } else {
                    console.log('🆕 Creating new user object');
                    const newUser: User = {
                        id: userData.$id,
                        name: userData.name,
                        email: userData.email,
                        cellNo: userData.phone || '',
                        role: userRole,
                        isDriverApproved: isDriverApproved,
                        vehicleInfo: vehicleInfo,
                    };
                    setUser(newUser);
                    await saveUserDataToStorage(newUser);
                }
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
            const userRole = await getUserRoleFromStorage(response.$id);
            const vehicleInfo = await getVehicleInfoFromStorage(response.$id);
            const isDriverApproved = checkDriverApproval(response.$id);

            console.log('🔐 Login - User ID:', response.$id, 'Role from storage:', userRole, 'Vehicle Info:', vehicleInfo);

            const userData: User = {
                id: response.$id,
                name: response.name,
                email: response.email,
                cellNo: response.phone || '',
                role: userRole,
                isDriverApproved: isDriverApproved,
                vehicleInfo: vehicleInfo,
            };

            setUser(userData);
            await saveUserDataToStorage(userData);
            
            console.log('✅ Login completed - Final user:', userData);
        } catch (error) {
            console.log('Login error:', error);
            throw error;
        }
    }

    // ✅ UPDATED: Sign up with proper role persistence
    async function signUp(name: string, email: string, cellNo: string, password: string, role: UserRole = 'passenger') {
        try {
            const userAccount = await account.create(ID.unique(), email, password, name);
            
            // Save the role to storage immediately with user ID
            await saveUserRoleToStorage(userAccount.$id, role);
            
            await login(email, password);
            
            // Update user with cellNo and role after login
            const updatedUser: User = {
                id: userAccount.$id,
                name,
                email,
                cellNo,
                role,
                isDriverApproved: role === 'driver',
            };
            
            setUser(updatedUser);
            await saveUserDataToStorage(updatedUser);
            
            console.log('✅ SignUp completed - User:', updatedUser);
            
        } catch (error) {
            console.log('Signup error:', error);
            throw error;
        }
    }

    // ✅ UPDATED: Special signup for drivers with proper persistence
    async function signUpAsDriver(name: string, email: string, cellNo: string, password: string, vehicleInfo: { type: string; number: string; capacity: number }) {
        try {
            const userAccount = await account.create(ID.unique(), email, password, name);
            
            // Save driver role to storage immediately with user ID
            await saveUserRoleToStorage(userAccount.$id, 'driver');
            
            // Save vehicle info to storage
            await saveVehicleInfoToStorage(userAccount.$id, vehicleInfo);
            
            await login(email, password);
            
            // Set the user as a driver with vehicle info
            const driverUser: User = {
                id: userAccount.$id,
                name,
                email,
                cellNo,
                role: 'driver',
                isDriverApproved: true,
                vehicleInfo: vehicleInfo,
            };
            
            setUser(driverUser);
            await saveUserDataToStorage(driverUser);
            
            console.log('✅ Driver SignUp completed - User:', driverUser);
            
        } catch (error) {
            console.log('Driver signup error:', error);
            throw error;
        }
    }

    // ✅ UPDATED: Switch between passenger and driver roles with persistence
    async function switchRole(role: UserRole) {
        if (!user) return;

        // Save the new role to storage with user ID
        await saveUserRoleToStorage(user.id, role);
        
        const updatedUser = { 
            ...user, 
            role 
        };
        
        setUser(updatedUser);
        await saveUserDataToStorage(updatedUser);
        
        console.log(`🔄 Switched to ${role} mode for user:`, user.id);
    }

    // ✅ UPDATED: Update user information with persistence
    async function updateUser(updates: Partial<User>) {
        if (!user) return;
        
        const updatedUser = { ...user, ...updates };
        setUser(updatedUser);
        
        // If role is being updated, save it to storage
        if (updates.role) {
            await saveUserRoleToStorage(user.id, updates.role);
        }
        
        // If vehicle info is being updated, save it to storage
        if (updates.vehicleInfo) {
            await saveVehicleInfoToStorage(user.id, updates.vehicleInfo);
        }
        
        await saveUserDataToStorage(updatedUser);
    }

    async function logOut() {
        try {
            await account.deleteSession('current');
            // Don't clear AsyncStorage so role persists between sessions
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