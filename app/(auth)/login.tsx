import React, { useEffect, useState } from 'react'
import { View, StyleSheet, Text, KeyboardAvoidingView, ScrollView, Platform, Alert,} from 'react-native'
import ThemedTextInput from '@/components/ThemedTextInput'
import BGLogin from '@/components/BGLogin'
import { Link, router, useRouter } from 'expo-router'
import ThemedButton from '@/components/ThemedButton'
import ThemedText from '@/components/ThemedText'
import { useUser } from '@/hooks/useUser'
import { account } from '@/lib/appwrite'


const login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, user, loading } = useUser();
    const [isLoggingIn, setIsLoggingIn] = useState(false);

    // ✅ UPDATED: Redirect based on user role
    useEffect(() => {
        if (user && !loading && !isLoggingIn) {
            console.log('User after login:', user); // Debug log
            if (user.role === 'driver' && user.isDriverApproved) {
                console.log('Redirecting to driver booking page');
                router.replace('/(driver)/driver-booking');
            } else {
                console.log('Redirecting to passenger booking');
                router.replace('/(inside)/bookingPg');
            }
        }
    }, [user, loading, isLoggingIn]);
    
    const handleLogin = async() =>{
        if (isLoggingIn) return;
        
        setIsLoggingIn(true);
        try {
            try {
                await account.deleteSession('current');
            } catch{
                // Ignore error if no session exists
            }

            await login(email, password);
            
            // Clear fields
            setEmail("");
            setPassword("");

            // ✅ REMOVED: Don't show alert that interferes with redirect
            // The useEffect will handle the redirect automatically
            
        } catch (error: any) {
            console.log('Login error:', error);
            Alert.alert("Login Failed",
                        "Please check your credentials and try again",
                        [{ text: "OK"}]
            );
        } finally {
            setIsLoggingIn(false);
        }
    };

     if (loading) {
        return (
        <BGLogin style={styles.background}>
            <View style={styles.loadingContainer}>
            <ThemedText>Checking authentication...</ThemedText>
            </View>
        </BGLogin>
        );
    }

  return (
    <BGLogin style={styles.background}>
        <KeyboardAvoidingView style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={0}>
                <ScrollView contentContainerStyle={styles.scrollContainer}
                   keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} >
                        <View style={styles.formSection}>
                            <View style={styles.innerContent}>
                                <Text style={[{ fontSize: 38,}, styles.loginST]}>Login</Text>
                                <ThemedText style={[styles.labelS,{marginTop:"15%"}]}>Email</ThemedText>
                                <ThemedTextInput style={[styles.inputFields,{ marginTop: 1,}]}
                                                 placeholder="Enter email address"
                                                 keyboardType='email-address'
                                                 onChangeText={setEmail}
                                                 value={email}
                                                 editable={!isLoggingIn}/>
                                <ThemedText style={[styles.labelS,{marginTop:"3%"}]}>Password</ThemedText>
                                <ThemedTextInput style={[styles.inputFields,{ marginTop: 3,}]}
                                                 placeholder="Enter password"
                                                 secureTextEntry
                                                 onChangeText={setPassword}
                                                 value={password}
                                                 editable={!isLoggingIn}/>
                                <Link href="/(auth)/signUp">
                                    <ThemedText>Forgot Password</ThemedText>
                                </Link>
                                <ThemedButton 
                                    onPress={handleLogin} 
                                    style={[styles.loginBnt, isLoggingIn && styles.btnDisabled]}
                                    disabled={isLoggingIn}
                                >
                                    <ThemedText style={{fontSize: 20, color: "#f7fdffff"}}>
                                        {isLoggingIn ? 'Logging In...' : 'Log In'}
                                    </ThemedText>
                                </ThemedButton>
                                <ThemedText style={{alignSelf: "center"}}>Or continue with</ThemedText>
                                <View style={styles.btnsAll}>
                                    <ThemedButton 
                                        onPress={handleLogin} 
                                        style={[styles.btns, isLoggingIn && styles.btnDisabled]}
                                        disabled={isLoggingIn}
                                    >
                                        <ThemedText style={{fontSize: 18, color: "#f7fdffff"}}>Google</ThemedText>
                                   </ThemedButton>
                                   <ThemedButton 
                                        onPress={handleLogin} 
                                        style={[styles.btns, isLoggingIn && styles.btnDisabled]}
                                        disabled={isLoggingIn}
                                    >
                                        <ThemedText style={{fontSize: 18, color: "#f7fdffff"}}>FaceBook</ThemedText>
                                   </ThemedButton>
                                </View>
                            </View>
                        </View>
                </ScrollView>
        </KeyboardAvoidingView>
    </BGLogin>
  )
}

export default login

const styles= StyleSheet.create({
    background: {
    flex: 1, 
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    loadingText: {
        marginTop: 15,
        fontSize: 16,
        color: "#fafbffff",
        textAlign: 'center',
    },
    container:{
        flex: 1
    },
    scrollContainer:{
        flexGrow: 1,
        paddingHorizontal: -10,
    },
    formSection:{
        width: 430,
        height: "70%",
        marginTop: "40%",
        
        
    },labelS:{
        color: "#d9edffff",
        borderColor: "#d9edffff"
    },inputFields:{
        color: "#000000ff",
    },
    innerContent: {
    width: "75%",
    height: "30%",
    marginTop: 20,
    marginRight: 40,
    marginLeft: "5%"
    
    },loginBnt:{
       width: "70%",
       alignSelf: "center",
       alignItems: "center",    
    },
    btnDisabled: {
        opacity: 0.5,
    },
    logoSt:{
        width: "100%",
        height: "62%",
        marginBottom: 70
    },
    loginST:{
        paddingLeft: 105,
        color: "#fafbffff",
        borderWidth: 0,          
        borderColor: '#fafbffff',
    },
    btnsAll:{
        display:"flex",
        flexDirection: "row",
        gap: 13
    },
    btns:{
        width: "47%",
        alignItems: "center",
    }
})