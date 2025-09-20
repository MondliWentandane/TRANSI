import React from 'react'
import { StyleSheet, Pressable } from 'react-native'
import { Colors } from '@/constants/Colors'

const ThemedButton = ({style, ...props}) => {
  return (
    <Pressable  style={({pressed})=>[styles.btn,style, pressed && styles.pressed]} {...props}/>    
  )
}

export default ThemedButton

const styles = StyleSheet.create({
    btn:{
        backgroundColor: Colors.primary,
        borderRadius: 6,
        marginVertical: 15,
        height: 40,
        justifyContent: 'center',
        
    },
    pressed:{
        opacity: 0.5,
    }
})