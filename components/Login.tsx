
import React, { useState } from 'react';
import { Role, User } from '../types';
import { Icons } from '../constants';

interface LoginProps {
  onLogin: (u: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [selectedRole, setSelectedRole] = useState<Role>(Role.DOCTOR);
  const [name, setName] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onLogin({
      id: Math.random().toString().substr(2, 5),
      name,
      role: selectedRole
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] overflow-hidden animate-fadeIn border border-white">
        <div className="bg-teal-700 p-10 text-center text-white relative">
           <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-[2rem] mb-6 backdrop-blur-xl shadow-inner relative z-10">
            <Icons.Doctor />
          </div>
          <h1 className="text-3xl font-black relative z-10">عيادتي</h1>
        </div>
        
        <form onSubmit={handleLogin} className="p-10 space-y-8">
          <div className="space-y-4">
            <label className="block text-xs font-black text-slate-600 uppercase tracking-widest pr-2">اختر الصلاحية</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedRole(Role.DOCTOR)}
                className={`flex flex-col items-center gap-2 p-5 rounded-[2rem] border-4 transition-all active:scale-95 ${
                  selectedRole === Role.DOCTOR 
                    ? 'border-teal-600 bg-teal-50 text-teal-800 shadow-sm' 
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                }`}
              >
                <Icons.Doctor />
                <span className="font-black text-sm">دكتور</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole(Role.ASSISTANT)}
                className={`flex flex-col items-center gap-2 p-5 rounded-[2rem] border-4 transition-all active:scale-95 ${
                  selectedRole === Role.ASSISTANT 
                    ? 'border-teal-600 bg-teal-50 text-teal-800 shadow-sm' 
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                }`}
              >
                <Icons.Assistant />
                <span className="font-black text-sm">مساعد</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-black text-slate-600 uppercase tracking-widest pr-2">الاسم بالكامل</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border border-slate-200 focus:bg-white focus:ring-4 focus:ring-teal-500/10 outline-none transition-all font-bold text-slate-800 placeholder:text-slate-400"
              placeholder="مثال: د. أحمد محمد"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 text-white py-5 rounded-[1.5rem] font-black text-lg hover:bg-slate-800 shadow-2xl shadow-slate-900/20 transition-all hover:-translate-y-1 active:scale-95 active:translate-y-0"
          >
            دخول للنظام
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
