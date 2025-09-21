import React, { useState } from 'react'
import { View, StyleSheet, Text, KeyboardAvoidingView, ScrollView, Platform, TouchableWithoutFeedback, Keyboard, Alert,} from 'react-native'
import ThemedTextInput from '@/components/ThemedTextInput'
import BGLogin from '@/components/BGLogin'
import ThemedButton from '@/components/ThemedButton'
import ThemedText from '@/components/ThemedText'
import { useUser } from '@/hooks/useUser'
import { useRouter } from 'expo-router'


const signIn = () => {

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [cellNo, setCellNo] = useState('');
    const [password, setPassword] = useState('');

    const {signUp } = useUser();
    const router = useRouter();

    const handleSignUp = async() =>{
        try {
            await signUp(name, email,cellNo, password);
            //== Below I will be clearing the input fields of the user
            setName("");
            setEmail("");
            setCellNo("");
            setPassword("");
            Alert.alert("Success",
                         "Signed Up Successfully, you can now Log In.",
                         [{
                            text: "OK",
                            onPress:()=> router.replace("/(auth)/login")
                         }]
            );

        } catch (error: any) {
            Alert.alert("SignUp Failed",
                         "Please check your credentials if they are all provided and valid",
                         [{text:"OK"}]
            )
        }
    }

  return (
    <BGLogin style={styles.background}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <KeyboardAvoidingView style={styles.container} 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}>
                    <ScrollView contentContainerStyle={styles.scrollContainer}
                    keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} >
                            <View style={styles.formSection}>
                                <View style={styles.innerContent}>
                                    <Text style={[{ fontSize: 35,}, styles.signInST]}>Create your FREE account</Text>
                                    <ThemedText style={[styles.labelS,{marginTop:"5%"}]}>Name</ThemedText>
                                    <ThemedTextInput style={[styles.inputFields,{ marginTop: 1,}]} 
                                                    placeholder="Enter your username"
                                                    onChangeText={setName}
                                                    value={name}/>
                                    <ThemedText style={[styles.labelS,{marginTop:"3%"}]}>Email</ThemedText>
                                    <ThemedTextInput style={[styles.inputFields,{ marginTop: 1,}]}
                                                    placeholder="Enter email address"
                                                    keyboardType='email-address'
                                                    onChangeText={setEmail}
                                                    value={email}/>
                                    <ThemedText style={[styles.labelS,{marginTop:"3%"}]}>Cell No</ThemedText>
                                    <ThemedTextInput style={[styles.inputFields,{ marginTop: 3,}]} 
                                                    placeholder="Enter your phone number"
                                                    onChangeText={setCellNo}
                                                    value={cellNo}/>
                                    <ThemedText style={[styles.labelS,{marginTop:"3%"}]}>New Password</ThemedText>
                                    <ThemedTextInput style={[styles.inputFields,{ marginTop: 3,}]}
                                                    placeholder="Enter password"
                                                    secureTextEntry
                                                    onChangeText={setPassword}
                                                    value={password}/>                               
                                    <ThemedButton onPress={handleSignUp} style={styles.loginBnt}>
                                    <ThemedText style={{fontSize: 20, color: "#f7fdffff"}}>Create your Account</ThemedText>
                                    </ThemedButton>
                                </View>
                            </View>
                    </ScrollView>
            </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
    </BGLogin>
  )
}

export default signIn

const styles= StyleSheet.create({
    background: {
    flex: 1, 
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
        
    },
    innerContent: {
    width: "75%",
    height: "30%",
    marginTop: 30,
    marginRight: 40,
    marginLeft: "5%"
    
    },loginBnt:{
       width: "70%",
       alignSelf: "center",
       alignItems: "center",    
    },
    logoSt:{
        width: "100%",
        height: "62%",
        marginBottom: 70
    },
    signInST:{
        paddingLeft: 59,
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
