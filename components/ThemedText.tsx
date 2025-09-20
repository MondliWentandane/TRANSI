import React from 'react'
import { Text, useColorScheme, StyleSheet, TextProps, TextStyle } from 'react-native'
import { Colors } from '@/constants/Colors'

const ThemedText:React.FC<TextProps & {title?: boolean,style?: TextStyle | TextStyle[]}> = ({style, title = false, ...props}) => {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? "light"]
    const textColor = title? theme.title: theme.text;

  return (
    <Text style={[{color: textColor}, styles.textS, style]} {...props}/>
  )
}

export default ThemedText

const styles = StyleSheet.create({
    textS:{
        
    }
})
