// Панели и окна прототипа открываются внутри рамки 1440×900, а не поверх всей страницы
import { createContext, useContext } from 'react'
export const FrameContext = createContext(null)
export const useFrame = () => useContext(FrameContext)
