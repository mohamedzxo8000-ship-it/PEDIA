
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Role, User, Patient, PatientStatus, AppState } from './types';
import { Icons } from './constants';
import Dashboard from './components/Dashboard';
import PatientList from './components/PatientList';
import PatientDetail from './components/PatientDetail';
import Login from './components/Login';
import { saveToIndexedDB, loadFromIndexedDB } from './storage';

const HEARTBEAT_PREFIX = 'user_active_';

const Navigation: React.FC<{ currentUser: User; onLogout: () => void }> = ({ currentUser, onLogout }) => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: '/', label: 'الرئيسية', icon: <Icons.Dashboard /> },
    { path: '/patients', label: 'الحالات', icon: <Icons.Patient /> },
  ];

  return (
    <>
      <aside className="hidden md:flex flex-col w-64 bg-white border-l border-slate-200 h-screen sticky top-0 z-30 shadow-sm">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-bold text-teal-600 flex items-center gap-2">
            <Icons.Doctor />
            <span>عيادتي</span>
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                isActive(item.path) ? 'bg-teal-50 text-teal-700 font-bold shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${currentUser.role === Role.DOCTOR ? 'bg-teal-600 text-white' : 'bg-slate-800 text-white'}`}>
              {currentUser.role === Role.DOCTOR ? <Icons.Doctor /> : <Icons.Assistant />}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-slate-900 truncate">{currentUser.name}</p>
              <p className="text-[10px] font-black uppercase text-slate-400">{currentUser.role === Role.DOCTOR ? 'طبيب' : 'مساعد'}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors font-bold text-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>خروج</span>
          </button>
        </div>
      </aside>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 flex justify-around items-center p-2 shadow-[0_-4px_15px_rgba(0,0,0,0.08)]">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1 p-2 min-w-[70px] transition-all ${
              isActive(item.path) ? 'text-teal-600 scale-105 font-bold' : 'text-slate-400'
            }`}
          >
            {item.icon}
            <span className="text-[10px]">{item.label}</span>
          </Link>
        ))}
        <button onClick={onLogout} className="flex flex-col items-center gap-1 p-2 min-w-[70px] text-red-400 font-bold">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          <span className="text-[10px]">خروج</span>
        </button>
      </nav>
    </>
  );
};

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({ currentUser: null, patients: [] });
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const saved = await loadFromIndexedDB();
        if (saved) setState({ currentUser: saved.currentUser || null, patients: saved.patients || [] });
      } catch (e) { console.error(e); } finally { setIsLoaded(true); }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      saveToIndexedDB(state).catch(console.error);
    }
  }, [state, isLoaded]);

  useEffect(() => {
    if (state.currentUser) {
      const interval = setInterval(() => {
        const key = `${HEARTBEAT_PREFIX}${state.currentUser?.role}_${state.currentUser?.name}`;
        localStorage.setItem(key, Date.now().toString());
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [state.currentUser]);

  const login = (user: User) => setState(prev => ({ ...prev, currentUser: user }));
  const logout = () => setState(prev => ({ ...prev, currentUser: null }));

  const addPatient = (patient: Omit<Patient, 'id' | 'createdAt' | 'status' | 'files'>) => {
    const newPatient: Patient = {
      ...patient,
      id: Math.random().toString(36).substr(2, 6).toUpperCase(),
      createdAt: new Date().toISOString(),
      status: PatientStatus.WAITING,
      files: []
    };
    setState(prev => ({ ...prev, patients: [newPatient, ...prev.patients] }));
  };

  const deletePatient = (id: string) => {
    // التأكد من أن المسح يتم على مصفوفة المرضى بشكل مباشر
    setState(prev => {
      const filtered = prev.patients.filter(p => p.id !== id);
      return { ...prev, patients: filtered };
    });
  };

  const updatePatientStatus = (id: string, status: PatientStatus) => {
    setState(prev => ({ ...prev, patients: prev.patients.map(p => p.id === id ? { ...p, status } : p) }));
  };

  const updatePatientMedical = (id: string, diagnosis: string, newFiles: any[], deletedFileIndices?: number[]) => {
    setState(prev => ({
      ...prev,
      patients: prev.patients.map(p => {
        if (p.id !== id) return p;
        let updatedFiles = [...p.files];
        if (deletedFileIndices) {
            updatedFiles = updatedFiles.filter((_, idx) => !deletedFileIndices.includes(idx));
        }
        return { 
          ...p, 
          diagnosis: diagnosis,
          files: [...updatedFiles, ...newFiles] 
        };
      })
    }));
  };

  if (!isLoaded) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!state.currentUser) return <Login onLogin={login} />;

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row relative">
        <Navigation currentUser={state.currentUser} onLogout={logout} />
        <main className="flex-1 overflow-y-auto p-4 md:p-10 pb-24 md:pb-8">
          <Routes>
            <Route path="/" element={<Dashboard patients={state.patients} currentUser={state.currentUser} />} />
            <Route path="/patients" element={<PatientList patients={state.patients} onAdd={addPatient} onDelete={deletePatient} onStatusChange={updatePatientStatus} role={state.currentUser.role} currentUser={state.currentUser} />} />
            <Route path="/patients/:id" element={<PatientDetail patients={state.patients} onUpdate={updatePatientMedical} role={state.currentUser.role} />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
        <div className="fixed bottom-4 left-4 z-[60] pointer-events-none hidden md:block select-none opacity-40">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{`{MohamedMoaz}`}</p>
        </div>
      </div>
    </Router>
  );
};

export default App;
