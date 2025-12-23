"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, Lock, User, CheckCircle } from 'lucide-react';
import api from '../lib/api';

function Toast({ message, type }) {
  return (
    <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg ${
      type === 'success' ? 'bg-green-500' : 'bg-red-500'
    } text-white z-50`}>
      {message}
    </div>
  );
}
localStorage.setItem("token","eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2OTA4Yzc3YmRjZWVkODI1YTQ2NjAzOTkiLCJwaG9uZSI6IjkxOTU2OTEyNTA0OCIsImlhdCI6MTc2NDQ5NDQyOCwiZXhwIjoxNzY1NzkwNDI4fQ.pHyq7x7mQUKCdeO1HhXdhdQfQq_H-ieXHIDfJaMocYs")
function LoginPage({ onSwitchToSignup, onLoginSuccess }) {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handlePhoneSubmit = async () => {
    if (phoneNumber.length !== 10) {
      showToast('Please enter a valid 10-digit phone number', 'error');
      return;
    }

    setLoading(true);
    try {
      const fullPhone = `91${phoneNumber}`;
      await api.post('/auth/send-otp', { phone: fullPhone });
      showToast('OTP sent to +91 ' + phoneNumber);
      setShowOtpInput(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp.length !== 6) {
      showToast('Please enter a valid 6-digit OTP', 'error');
      return;
    }

    setLoading(true);
    try {
      const fullPhone = `91${phoneNumber}`;
      const res = await api.post('/auth/verify-otp', {
        phone: fullPhone,
        otp: otp
      });

      const token = res.data?.token;
      const user = res.data?.user;

      if (token) {
        localStorage.setItem('token', token);
      }
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }

      showToast('Login successful!');
      await new Promise(resolve => setTimeout(resolve, 800));
      router.push('/profile');
      onLoginSuccess?.(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhoneNumber(value);
  };

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(value);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      if (!showOtpInput) {
        handlePhoneSubmit();
      } else {
        handleOtpSubmit();
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      {toast && <Toast message={toast.message} type={toast.type} />}
      
      <div className="w-full max-w-md">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Phone className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {showOtpInput ? 'Enter OTP' : 'Welcome Back'}
            </h1>
            <p className="text-gray-600 text-sm">
              {showOtpInput 
                ? `OTP sent to +91 ${phoneNumber}` 
                : 'Enter your phone number to continue'}
            </p>
          </div>

          {!showOtpInput ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 font-medium border-r border-gray-300 pr-3">
                    +91
                  </div>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    onKeyPress={handleKeyPress}
                    className="w-full pl-20 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="9560023234"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Enter your 10-digit mobile number
                </p>
              </div>

              <button
                onClick={handlePhoneSubmit}
                disabled={loading || phoneNumber.length !== 10}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={otp}
                    onChange={handleOtpChange}
                    onKeyPress={handleKeyPress}
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-center text-2xl tracking-widest font-semibold"
                    placeholder="• • • • • •"
                    maxLength="6"
                  />
                </div>

              </div>

              <button
                onClick={handleOtpSubmit}
                disabled={loading || otp.length !== 6}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <button
                onClick={() => {
                  setShowOtpInput(false);
                  setOtp('');
                }}
                className="w-full text-gray-600 text-sm hover:text-gray-800 transition-colors"
              >
                Change Phone Number
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              Don&apos;t have an account?{' '}
              <button
                onClick={onSwitchToSignup}
                className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SignupPage({ onSwitchToLogin, onSignupSuccess }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [name, setName] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSignupSubmit = async () => {
    if (phoneNumber.length !== 10) {
      showToast('Please enter a valid 10-digit phone number', 'error');
      return;
    }

    if (!name.trim()) {
      showToast('Please enter your name', 'error');
      return;
    }

    setLoading(true);
    try {
      const fullPhone = `91${phoneNumber}`;
      await api.post('/auth/send-otp', {
        phone: fullPhone,
        name: name.trim(),
        flow: 'signup'
      });
      showToast('OTP sent to +91 ' + phoneNumber);
      setShowOtpInput(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Signup failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (otp.length !== 6) {
      showToast('Please enter a valid 6-digit OTP', 'error');
      return;
    }

    setLoading(true);
    try {
      const fullPhone = `91${phoneNumber}`;
      const res = await api.post('/auth/verify-otp', { 
        phone: fullPhone, 
        otp: otp,
        name: name.trim()
      });
      
      showToast('Signup successful!');
      setTimeout(() => {
        onSignupSuccess(res.data);
      }, 1000);
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhoneNumber(value);
  };

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(value);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      if (!showOtpInput) {
        handleSignupSubmit();
      } else {
        handleOtpSubmit();
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-100 px-4">
      {toast && <Toast message={toast.message} type={toast.type} />}
      
      <div className="w-full max-w-md">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
              <User className="w-8 h-8 text-purple-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {showOtpInput ? 'Enter OTP' : 'Create Account'}
            </h1>
            <p className="text-gray-600 text-sm">
              {showOtpInput 
                ? `OTP sent to +91 ${phoneNumber}` 
                : 'Sign up to get started'}
            </p>
          </div>

          {!showOtpInput ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 font-medium border-r border-gray-300 pr-3">
                    +91
                  </div>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    onKeyPress={handleKeyPress}
                    className="w-full pl-20 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    placeholder="9560023234"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Enter your 10-digit mobile number
                </p>
              </div>

              <button
                onClick={handleSignupSubmit}
                disabled={loading || phoneNumber.length !== 10 || !name.trim()}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={otp}
                    onChange={handleOtpChange}
                    onKeyPress={handleKeyPress}
                    className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-center text-2xl tracking-widest font-semibold"
                    placeholder="• • • • • •"
                    maxLength="6"
                  />
                </div>

              </div>

              <button
                onClick={handleOtpSubmit}
                disabled={loading || otp.length !== 6}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>

              <button
                onClick={() => {
                  setShowOtpInput(false);
                  setOtp('');
                }}
                className="w-full text-gray-600 text-sm hover:text-gray-800 transition-colors"
              >
                Change Phone Number
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-gray-600 text-sm">
              Already have an account?{' '}
              <button
                onClick={onSwitchToLogin}
                className="font-semibold text-purple-600 hover:text-purple-700 hover:underline"
              >
                Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfilePage({ userData, onLogout }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-100 px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Profile
            </h1>
            <p className="text-gray-600">Welcome back!</p>
          </div>

          <div className="space-y-4 mb-8">
            {userData.user.name && (
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Name</p>
                <p className="text-lg font-semibold text-gray-900">
                  {userData.user.name}
                </p>
              </div>
            )}
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Phone Number</p>
              <p className="text-lg font-semibold text-gray-900">
                +{userData.user.phone}
              </p>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Auth Token</p>
              <p className="text-sm font-mono text-gray-700 break-all">
                {userData.token}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 transition-all"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState('login');
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/profile');
    }
  }, [router]);

  const handleSignupSuccess = async (data) => {
    const token = data?.token;
    const user = data?.user;

    if (token) {
      localStorage.setItem('token', token);
    }
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }

    setUserData(data);
    await new Promise(resolve => setTimeout(resolve, 800));
    router.push('/profile');
  };

  if (currentPage === 'login') {
    return (
      <LoginPage
        onSwitchToSignup={() => setCurrentPage('signup')}
        onLoginSuccess={handleSignupSuccess}
      />
    );
  }

  if (currentPage === 'signup') {
    return (
      <SignupPage
        onSwitchToLogin={() => setCurrentPage('login')}
        onSignupSuccess={handleSignupSuccess}
      />
    );
  }

  return null;
}