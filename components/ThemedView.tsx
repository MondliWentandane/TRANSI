import React from 'react'
import { StyleSheet, View, ViewProps, ViewStyle } from 'react-native'

const ThemedView:React.FC<ViewProps & {style?: ViewStyle | ViewStyle[]}> = ({style, ...props}) => {
  return (
    <View style={[styles.container, style]} {...props}/>
  )
}

export default ThemedView;

const styles = StyleSheet.create({
    container:{
        flex: 1,
        backgroundColor: "#d729ddff"
    }
})
