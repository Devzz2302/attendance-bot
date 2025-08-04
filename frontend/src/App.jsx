import React, { useState, useEffect } from 'react'
import './App.css'
import axios from 'axios'
import { ToastContainer, toast } from 'react-toastify'

const App = () => {

  const [status, setStatus] = useState(false);

  const startAttendance = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/start`, { withCredentials : true });
      toast.info(response.data.message, {
        position: "top-right",
        autoClose: 2000,
        pauseOnHover: false,
        theme: "dark",
      });
      setStatus(true);
    } catch (err) {
      toast.error(response.data.message || 'Something Went Wrong!', {
        position: "top-right",
        autoClose: 2000,
        pauseOnHover: false,
        theme: "dark",
      });
    }
  }

  const stopAttendance = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/stop`, { withCredentials : true });
      toast.info(response.data.message, {
        position: "top-right",
        autoClose: 2000,
        pauseOnHover: false,
        theme: "dark",
      });
      setStatus(false);
    } catch (err) {
      toast.error(response.data.message || 'Something Went Wrong!', {
        position: "top-right",
        autoClose: 2000,
        pauseOnHover: false,
        theme: "dark",
      });
    }
  }
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/status`, { withCredentials : true });
        setStatus(response.data.running);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Something Went Wrong!', {
          position: "top-right",
          autoClose: 2000,
          pauseOnHover: false,
          theme: "dark",
        });
      }
    }
    fetchStatus();
  }, []);
  return (
    <>
      <main>
        <div className='container'>
          <h1>Auto Attendance</h1>
          <span>{status ? '🟢 Active' : '🔴 Inactive'}</span>
          <div className="btn-container">
            <button className='start' onClick={startAttendance}><i className="ri-play-large-line"></i> Start</button>
            <button className='stop' onClick={stopAttendance}><i className="ri-stop-large-line"></i> Stop</button>
          </div>
          <p>Attendance mark karlo baby❤️</p>
        </div>
      </main>
      <ToastContainer />
    </>
  )
}

export default App