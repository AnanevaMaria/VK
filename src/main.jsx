import React from 'react'
import ReactDOM from 'react-dom/client'
import "./assets/index.css";    
import './quiz-theme.css' 
import App from './App.jsx'

const API_URL = 'http://localhost:5000';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)