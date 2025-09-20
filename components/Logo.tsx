import React from 'react'
import { Image } from 'react-native'
import TheLogo from '../assets/img/logo.png'

const Logo = ({...props}) => {
  return (
    <Image source={TheLogo} {...props} />
  )
}

export default Logo;
