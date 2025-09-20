import React from 'react'
import { ImageBackground, StyleSheet } from 'react-native'
import TheBGimg from '../assets/img/BackgroundLogin3.png'

const BGLogin = ({ ...props}) => {
  return (
    <ImageBackground source={TheBGimg} {...props}></ImageBackground>
  )
}

export default BGLogin;