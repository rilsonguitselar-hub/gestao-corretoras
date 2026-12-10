import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Inicio from './Inicio.jsx'
import './index.css'

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <Inicio />
  </StrictMode>,
)
