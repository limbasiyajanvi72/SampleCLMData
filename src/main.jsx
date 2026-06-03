import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CongaSEAuthWrapper } from "congase-auth-provider";

createRoot(document.getElementById('root')).render(
  <StrictMode>
      <CongaSEAuthWrapper redirectPathAfterLogin="/" loginPath="/auth/login">
    <App />
    </CongaSEAuthWrapper>
  </StrictMode>
)
