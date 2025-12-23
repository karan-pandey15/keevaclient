"use client"

import React, { useState, useEffect } from 'react';
import { User, Phone, MapPin, Calendar, CreditCard, Building2, Edit2, Trash2, Save, X } from 'lucide-react';

// Toast Component
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';

  return (
    <div className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-slide-in`}>
      {message}
    </div>
  );
};

const ProfileAvatar = ({ name, photo }) => {
  if (photo && photo !== 'https://example.com/uploads/admin-profile.jpg') {
    return (
      <img src={photo} alt="Profile" className="w-20 h-20 rounded-full object-cover" />
    );
  }
  
  const initial = name ? name.charAt(0).toUpperCase() : 'A';
  return (
    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
      {initial}
    </div>
  );
};

const InfoCard = ({ icon: Icon, label, value, editable, isEditing, onChange, name, type = "text" }) => (
  <div className="bg-white p-4 rounded-lg border border-gray-200">
    <div className="flex items-start gap-3">
      <div className="p-2 bg-orange-50 rounded-lg">
        <Icon className="w-5 h-5 text-orange-500" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        {isEditing && editable ? (
          <input
            type={type}
            name={name}
            value={value || ''}
            onChange={onChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        ) : (
          <p className="text-gray-900 font-medium">{value || 'Not provided'}</p>
        )}
      </div>
    </div>
  </div>
);

export default function AdminProfile() {
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (message, type) => {
    setToast({ message, type });
  };

  const apiCall = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(`http://localhost:4000${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await apiCall('/partner/profile/me');
      if (data.ok) {
        setProfileData(data.partner);
        setEditedData(data.partner);
      }
    } catch (error) {
      showToast('Failed to fetch profile', 'error');
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditedData({ ...profileData });
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedData({ ...profileData });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditedData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      const response = await apiCall(`/partner/${profileData._id}`, {
        method: 'PUT',
        body: JSON.stringify(editedData),
      });
      
      if (response.ok) {
        setProfileData(response.partner || editedData);
        setIsEditing(false);
        showToast('Profile updated successfully', 'success');
      }
    } catch (error) {
      showToast('Failed to update profile', 'error');
      console.error('Error updating profile:', error);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete your profile? This action cannot be undone.')) {
      try {
        await apiCall(`/partner/${profileData._id}`, {
          method: 'DELETE',
        });
        
        showToast('Profile deleted successfully', 'success');
        setTimeout(() => {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }, 2000);
      } catch (error) {
        showToast('Failed to delete profile', 'error');
        console.error('Error deleting profile:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">No profile data available</p>
      </div>
    );
  }

  const isAdmin = profileData.role === 'admin';
  const data = isEditing ? editedData : profileData;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar name={data.full_name} photo={data.profile_photo} />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{data.full_name}</h1>
                <p className="text-gray-500">{data.role === 'admin' ? 'Administrator' : 'Partner'}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${data.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {data.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {!isEditing ? (
                <>
                  <button
                    onClick={handleEdit}
                    className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-orange-500" />
            Personal Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoCard icon={Phone} label="Phone Number" value={data.phone_number} editable name="phone_number" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={Phone} label="Alternate Phone" value={data.alternate_phone_number} editable name="alternate_phone_number" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={Calendar} label="Date of Birth" value={data.date_of_birth} editable name="date_of_birth" type="date" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={User} label="Gender" value={data.gender} editable name="gender" isEditing={isEditing} onChange={handleChange} />
          </div>
        </div>

        {/* Address */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-orange-500" />
            Address
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoCard icon={MapPin} label="Address" value={data.address} editable name="address" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={MapPin} label="City" value={data.city} editable name="city" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={MapPin} label="State" value={data.state} editable name="state" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={MapPin} label="Pincode" value={data.pincode} editable name="pincode" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={MapPin} label="Area/Locality" value={data.area_locality} editable name="area_locality" isEditing={isEditing} onChange={handleChange} />
          </div>
        </div>

        {/* Bank Details */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-orange-500" />
            Bank Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoCard icon={User} label="Account Holder Name" value={data.account_holder_name} editable name="account_holder_name" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={Building2} label="Bank Name" value={data.bank_name} editable name="bank_name" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={CreditCard} label="Account Number" value={data.account_number} editable name="account_number" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={CreditCard} label="IFSC Code" value={data.ifsc_code} editable name="ifsc_code" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={CreditCard} label="UPI ID" value={data.upi_id} editable name="upi_id" isEditing={isEditing} onChange={handleChange} />
            <InfoCard icon={CreditCard} label="PAN Card" value={data.pan_card ? 'Uploaded' : 'Not uploaded'} />
          </div>
        </div>

        {/* Vehicle & Work Details - Only for non-admin */}
        {!isAdmin && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-orange-500" />
              Work & Vehicle Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <InfoCard icon={User} label="Rider Type" value={data.rider_type} editable name="rider_type" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={Calendar} label="Working Shift" value={data.working_shift} editable name="working_shift" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={User} label="Emergency Contact Name" value={data.emergency_contact_name} editable name="emergency_contact_name" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={Phone} label="Emergency Contact Number" value={data.emergency_contact_number} editable name="emergency_contact_number" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={User} label="Vehicle Type" value={data.vehicle_type} editable name="vehicle_type" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={User} label="Vehicle Model" value={data.vehicle_model} editable name="vehicle_model" isEditing={isEditing} onChange={handleChange} />
              <InfoCard icon={CreditCard} label="Vehicle Number" value={data.vehicle_number} editable name="vehicle_number" isEditing={isEditing} onChange={handleChange} />
            </div>
          </div>
        )}

        {/* Documents */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-orange-500" />
            Documents
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <InfoCard icon={CreditCard} label="Aadhaar Front" value={data.aadhaar_front ? 'Uploaded' : 'Not uploaded'} />
            <InfoCard icon={CreditCard} label="Aadhaar Back" value={data.aadhaar_back ? 'Uploaded' : 'Not uploaded'} />
            {!isAdmin && (
              <>
                <InfoCard icon={CreditCard} label="Driving License Front" value={data.driving_license_front ? 'Uploaded' : 'Not uploaded'} />
                <InfoCard icon={CreditCard} label="Driving License Back" value={data.driving_license_back ? 'Uploaded' : 'Not uploaded'} />
                <InfoCard icon={CreditCard} label="Vehicle RC" value={data.vehicle_rc ? 'Uploaded' : 'Not uploaded'} />
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}