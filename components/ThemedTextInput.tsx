import { Colors } from '@/constants/Colors';
import React from 'react'
import { TextInput, StyleSheet, useColorScheme, TextInputProps, TextStyle } from 'react-native'

const ThemedTextInput: React.FC<TextInputProps & {style?: TextStyle | TextStyle[]}> = ({style,...props}) => {
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? "light"]
  return (
    <TextInput style={[{backgroundColor:"#eaeef3ff",
                        color: theme.text,
                        borderRadius: 6
    },
     style
    ]}
    {...props}/>
  )
}



export default ThemedTextInput
