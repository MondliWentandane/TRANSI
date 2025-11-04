import React, { useState } from 'react'
import {
  View, StyleSheet, Text, KeyboardAvoidingView, ScrollView, Platform,
  TouchableWithoutFeedback, Keyboard, Alert
} from 'react-native'
import ThemedTextInput from '@/components/ThemedTextInput'
import BGLogin from '@/components/BGLogin'
import ThemedButton from '@/components/ThemedButton'
import ThemedText from '@/components/ThemedText'
import { useUser } from '@/hooks/useUser'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

type FormStep = 'userType' | 'personalInfo' | 'vehicleInfo' | 'complete';

const signIn = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cellNo, setCellNo] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState<'passenger' | 'driver'>('passenger');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleCapacity, setVehicleCapacity] = useState('');
  const [currentStep, setCurrentStep] = useState<FormStep>('userType');
  const [isLoading, setIsLoading] = useState(false);

  const { signUp, signUpAsDriver } = useUser();
  const router = useRouter();

  const isUserTypeValid = () => userType !== null;
  const isPersonalInfoValid = () => name && email && cellNo && password;
  const isVehicleInfoValid = () => vehicleType && vehicleNumber && vehicleCapacity;

  const handleNextStep = () => {
    if (currentStep === 'userType' && isUserTypeValid()) {
      setCurrentStep('personalInfo');
    } else if (currentStep === 'personalInfo' && isPersonalInfoValid()) {
      if (userType === 'driver') {
        setCurrentStep('vehicleInfo');
      } else {
        handleSignUp();
      }
    } else if (currentStep === 'vehicleInfo' && isVehicleInfoValid()) {
      handleSignUp();
    }
  };

  const handlePreviousStep = () => {
    if (currentStep === 'personalInfo') {
      setCurrentStep('userType');
    } else if (currentStep === 'vehicleInfo') {
      setCurrentStep('personalInfo');
    }
  };

  const handleSignUp = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      if (userType === 'driver') {
        await signUpAsDriver(
          name,
          email,
          cellNo,
          password,
          {
            type: vehicleType,
            number: vehicleNumber,
            capacity: parseInt(vehicleCapacity) || 4
          }
        );
      } else {
        await signUp(name, email, cellNo, password, 'passenger');
      }

      setName("");
      setEmail("");
      setCellNo("");
      setPassword("");
      setVehicleType("");
      setVehicleNumber("");
      setVehicleCapacity("");
      setCurrentStep('userType');

      // ✅ UPDATED: Success message for drivers (removed "pending approval")
      const successMessage = userType === 'driver'
        ? "Driver account created successfully! You can now Log In."
        : "Signed Up Successfully, you can now Log In.";

      Alert.alert("Success", successMessage, [{
        text: "OK",
        onPress: () => router.replace("/(auth)/login")
      }]);
    } catch (error: any) {
      console.error('Signup error:', error);
      Alert.alert(
        "SignUp Failed",
        error.message || "Please check your credentials if they are all provided and valid",
        [{ text: "OK" }]
      )
    } finally {
      setIsLoading(false);
    }
  };

  // ============ Step Forms ==============

  const renderUserTypeStep = () => (
    <>
      <ThemedText style={[styles.labelS, { marginTop: "5%" }]}>I want to join as:</ThemedText>
      <View style={styles.userTypeContainer}>
        <ThemedButton
          onPress={() => setUserType('passenger')}
          style={[
            styles.userTypeButton,
            userType === 'passenger' && styles.userTypeButtonActive
          ]}
        >
          <Ionicons
            name="person-outline"
            size={28}
            color={userType === 'passenger' ? '#fff' : '#d9edffff'}
          />
          <ThemedText style={[
            styles.userTypeText,
            userType === 'passenger' && styles.userTypeTextActive
          ]}>
            Passenger
          </ThemedText>
        </ThemedButton>
        <ThemedButton
          onPress={() => setUserType('driver')}
          style={[
            styles.userTypeButton,
            userType === 'driver' && styles.userTypeButtonActive
          ]}
        >
          <Ionicons
            name="car-outline"
            size={28}
            color={userType === 'driver' ? '#fff' : '#d9edffff'}
          />
          <ThemedText style={[
            styles.userTypeText,
            userType === 'driver' && styles.userTypeTextActive
          ]}>
            Driver
          </ThemedText>
        </ThemedButton>
      </View>
    </>
  );

  const renderPassengerForm = () => (
    <>
      <ThemedText style={[styles.labelS, { marginTop: "5%" }]}>Full Name</ThemedText>
      <ThemedTextInput
        style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter your full name"
        onChangeText={setName}
        value={name}
      />

      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>Email</ThemedText>
      <ThemedTextInput
        style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter your email"
        keyboardType='email-address'
        onChangeText={setEmail}
        value={email}
      />

      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>Cell No</ThemedText>
      <ThemedTextInput
        style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter your phone number"
        keyboardType='phone-pad'
        onChangeText={setCellNo}
        value={cellNo}
      />

      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>Password</ThemedText>
      <ThemedTextInput
        style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter password"
        secureTextEntry
        onChangeText={setPassword}
        value={password}
      />
    </>
  );

  const renderDriverPersonalInfoStep = () => (
    <>
      <ThemedText style={[styles.labelS, { marginTop: "5%" }]}>Name</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter your full name"
        onChangeText={setName}
        value={name} />
      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>Email</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="Enter email address"
        keyboardType='email-address'
        onChangeText={setEmail}
        value={email} />
      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>Cell No</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 3 }]}
        placeholder="Enter your phone number"
        keyboardType='phone-pad'
        onChangeText={setCellNo}
        value={cellNo} />
      <ThemedText style={[styles.labelS, { marginTop: "3%" }]}>New Password</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 3 }]}
        placeholder="Enter password"
        secureTextEntry
        onChangeText={setPassword}
        value={password} />
    </>
  );

  const renderVehicleInfoStep = () => (
    <>
      <ThemedText style={[styles.labelS, { marginTop: "5%", fontSize: 18, fontWeight: 'bold' }]}>Vehicle Information</ThemedText>

      <ThemedText style={[styles.subLabel, { marginTop: "3%" }]}>Vehicle Type</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="e.g., Toyota Quantum, Sedan, SUV"
        onChangeText={setVehicleType}
        value={vehicleType} />

      <ThemedText style={[styles.subLabel, { marginTop: "3%" }]}>Vehicle Number</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="e.g., ABC 123 GP"
        onChangeText={setVehicleNumber}
        value={vehicleNumber} />

      <ThemedText style={[styles.subLabel, { marginTop: "3%" }]}>Passenger Capacity</ThemedText>
      <ThemedTextInput style={[styles.inputFields, { marginTop: 1 }]}
        placeholder="e.g., 4, 10, 15"
        keyboardType='numeric'
        onChangeText={setVehicleCapacity}
        value={vehicleCapacity} />

      <View style={styles.noteContainer}>
        <Ionicons name="information-circle-outline" size={14} color="#d9edffff" />
        <ThemedText style={styles.noteText}>
          Driver accounts require approval before accepting rides.
        </ThemedText>
      </View>
    </>
  );

  const getStepTitle = () => {
    switch (currentStep) {
      case 'userType': return 'Create your FREE account';
      case 'personalInfo': return userType === 'passenger' ? 'Passenger Details' : 'Personal Information';
      case 'vehicleInfo': return 'Vehicle Details';
      default: return 'Create your FREE account';
    }
  };

  const getButtonText = () => {
    if (isLoading) return 'Creating Account...';
    if (userType === 'passenger' && currentStep === 'personalInfo') return 'Create Account';
    if (userType === 'passenger' && currentStep === 'userType') return 'Continue';
    switch (currentStep) {
      case 'userType': return 'Continue';
      case 'personalInfo': return 'Continue';
      case 'vehicleInfo': return 'Apply as Driver';
      default: return 'Continue';
    }
  };

  const isCurrentStepValid = () => {
    if (isLoading) return false;
    switch (currentStep) {
      case 'userType': return isUserTypeValid();
      case 'personalInfo': return isPersonalInfoValid();
      case 'vehicleInfo': return isVehicleInfoValid();
      default: return false;
    }
  };

  return (
    <BGLogin style={styles.background}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
          <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.formSection}>
              <View style={styles.innerContent}>
                <Text style={[{ fontSize: 35, }, styles.signInST]}>
                  {getStepTitle()}
                </Text>

                {currentStep === 'userType' && renderUserTypeStep()}
                {userType === 'passenger' && currentStep === 'personalInfo' && renderPassengerForm()}
                {userType === 'driver' && currentStep === 'personalInfo' && renderDriverPersonalInfoStep()}
                {userType === 'driver' && currentStep === 'vehicleInfo' && renderVehicleInfoStep()}

                {currentStep !== 'userType' && (
                  <View style={styles.btnsAll}>
                    <ThemedButton onPress={handlePreviousStep} style={styles.btns} disabled={isLoading}>
                      <Ionicons name="arrow-back" size={18} color="#f7fdffff" />
                      <ThemedText style={{ fontSize: 16, color: "#f7fdffff", marginLeft: 6 }}>Back</ThemedText>
                    </ThemedButton>

                    <ThemedButton
                      onPress={handleNextStep}
                      style={[styles.btns, !isCurrentStepValid() && styles.btnDisabled]}
                      disabled={!isCurrentStepValid() || isLoading}
                    >
                      <ThemedText style={{ fontSize: 16, color: "#f7fdffff" }}>{getButtonText()}</ThemedText>
                      {currentStep !== 'vehicleInfo' && !isLoading && (
                        <Ionicons name="arrow-forward" size={18} color="#f7fdffff" style={{ marginLeft: 6 }} />
                      )}
                    </ThemedButton>
                  </View>
                )}

                {currentStep === 'userType' && (
                  <ThemedButton
                    onPress={handleNextStep}
                    style={[styles.loginBnt, !isCurrentStepValid() && styles.btnDisabled]}
                    disabled={!isCurrentStepValid() || isLoading}
                  >
                    <ThemedText style={{ fontSize: 20, color: "#f7fdffff" }}>{getButtonText()}</ThemedText>
                  </ThemedButton>
                )}
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </BGLogin>
  )
}

export default signIn

const styles = StyleSheet.create({
  background:{ 
    flex: 1 
  },
  container:{ 
    flex: 1 
  },
  scrollContainer: {
    flexGrow: 1, 
    paddingHorizontal: -10 
  },
  formSection: {
     width: 430,
     height: "70%", 
     marginTop: "40%" 
   },
  labelS: { 
    color: "#d9edffff", 
    borderColor: "#d9edffff" 
},
  subLabel: { 
    color: "#d9edffff", 
    borderColor: "#d9edffff", 
    fontSize: 14 
},
  inputFields: {
    color: "#000000ff"
  },
  innerContent: { 
    width: "75%", 
    height: "30%", 
    marginTop: 30, 
    marginRight: 40, 
    marginLeft: "5%" 
},
  loginBnt: {
    width: "70%", 
    alignSelf: "center", 
    alignItems: "center",
    justifyContent: "center", 
    backgroundColor: "#3045bdff",
    paddingVertical: 2, 
    borderRadius: 10, 
    marginTop: 30
  },
  btnDisabled: { 
    opacity: 0.5 
  },
  signInST: { 
    paddingLeft: 59, 
    color: "#fafbffff", 
    borderWidth: 0, 
    borderColor: '#fafbffff' },
  btnsAll: { 
    flexDirection: "row", 
    gap: 13, 
    marginTop: 20 },
  btns: {
    width: "47%",
    alignItems: "center", 
    flexDirection: 'row',
    justifyContent: 'center', 
    paddingVertical: 8, 
    backgroundColor: "#3045bdff",
    borderRadius: 10
  },
  userTypeContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginTop: 10, 
    gap: 10 
   },
    userTypeButton: {
        flex: 1, 
        paddingVertical: 7, 
        backgroundColor: 'transparent', 
        borderWidth: 1.5,
        borderColor: '#d9edffff', 
        borderRadius: 8, 
        flexDirection: 'row', 
        alignItems: 'center', 
        gap: 6
    },
    userTypeButtonActive: { 
        backgroundColor: '#3045bdff', 
        borderColor: '#3045bdff' 
    },
    userTypeText: { 
        fontSize: 15, 
        color: '#d9edffff', 
        textAlign: 'center' 
    },
    userTypeTextActive: { 
        color: '#ffffff', 
        fontWeight: 'bold' 
    },
    noteContainer: {
        flexDirection: 'row', 
        alignItems: 'center', 
        backgroundColor: 'rgba(217, 237, 255, 0.1)',
        padding: 10, 
        borderRadius: 6, 
        marginTop: 10, 
        gap: 6,
    },
    noteText: {
        flex: 1, 
        fontSize: 11, 
        color: '#d9edffff', 
        lineHeight: 16 
    },
});