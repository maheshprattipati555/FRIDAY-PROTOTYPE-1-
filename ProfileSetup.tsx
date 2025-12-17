import React, { useState } from 'react';
import { Preferences } from '@capacitor/preferences';
import { User, MapPin, ShieldAlert, ArrowRight } from 'lucide-react';

interface ProfileSetupProps {
  onComplete: () => void;
}

const ProfileSetup: React.FC<ProfileSetupProps> = ({ onComplete }) => {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [secret, setSecret] = useState('');

  const handleSave = async () => {
    if (!name || !city || !secret) {
      alert("Sir, mandatory fields are missing. I cannot calibrate without data.");
      return;
    }

    // Save to Capacitor Preferences (Persistent Storage)
    await Preferences.set({ key: 'friday_user_name', value: name });
    await Preferences.set({ key: 'friday_user_location', value: city });
    await Preferences.set({ key: 'friday_security_phrase', value: secret });

    onComplete();
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-cyan-400 p-6 font-mono">
      <div className="w-full max-w-md border border-cyan-900/50 bg-gray-900/30 p-8 rounded-2xl shadow-[0_0_50px_rgba(8,145,178,0.1)]">
        
        <div className="text-center mb-8">
            <h1 className="text-3xl font-bold tracking-[0.2em] text-white mb-2">IDENTITY</h1>
            <div className="h-1 w-20 bg-cyan-500 mx-auto rounded-full"></div>
            <p className="text-cyan-700 mt-2 text-xs">CALIBRATING BIOMETRICS...</p>
        </div>

        <div className="space-y-6">
          {/* Name */}
          <div className="group">
            <label className="flex items-center text-xs font-bold mb-2 text-cyan-600 group-focus-within:text-cyan-400">
                <User size={12} className="mr-2"/> DESIGNATION (NAME)
            </label>
            <input 
              type="text" 
              placeholder="e.g. Boss, Mr. Stark"
              className="w-full bg-black/50 border border-cyan-800 rounded-lg p-4 text-white focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(34,211,238,0.2)] outline-none transition-all"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Location */}
          <div className="group">
            <label className="flex items-center text-xs font-bold mb-2 text-cyan-600 group-focus-within:text-cyan-400">
                <MapPin size={12} className="mr-2"/> BASE OF OPERATIONS
            </label>
            <input 
              type="text" 
              placeholder="e.g. Malibu, New York"
              className="w-full bg-black/50 border border-cyan-800 rounded-lg p-4 text-white focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(34,211,238,0.2)] outline-none transition-all"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          {/* Secret Phrase */}
          <div className="group">
            <label className="flex items-center text-xs font-bold mb-2 text-red-500/80 group-focus-within:text-red-400">
                <ShieldAlert size={12} className="mr-2"/> SECURITY OVERRIDE PHRASE
            </label>
            <input 
              type="password" 
              placeholder="For Protocol Activation"
              className="w-full bg-black/50 border border-red-900/50 rounded-lg p-4 text-white focus:border-red-500 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] outline-none transition-all"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
          </div>

          <button 
            onClick={handleSave}
            className="w-full bg-cyan-600/20 hover:bg-cyan-600 hover:text-black border border-cyan-500 text-cyan-400 font-bold py-4 rounded-lg text-lg mt-8 transition-all duration-300 flex items-center justify-center gap-2 group"
          >
            INITIALIZE SYSTEM <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform"/>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileSetup;