import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import HeroLab from './HeroLab'
import './index.css'

const isHeroLab = window.location.pathname.replace(/\/$/, '') === `${import.meta.env.BASE_URL}hero-lab`

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isHeroLab ? <HeroLab /> : <App />}
  </React.StrictMode>,
)
