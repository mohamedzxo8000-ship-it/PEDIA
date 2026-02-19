
import React, { useState, useEffect } from 'react';
import { Patient, PatientStatus, Role, User } from '../types';
import { Icons } from '../constants';
import { Link } from 'react-router-dom';

const HEARTBEAT_PREFIX = 'user_active_';

interface DashboardProps {
  patients: Patient[];
  currentUser: User;
}

const Dashboard: React.FC<DashboardProps> = ({ patients, currentUser }) => {
  const isDoctor = currentUser.role === Role.DOCTOR;
  const today = new Date().toISOString().split('T')[0];
  const todayPatients = patients.filter(p => p.createdAt.startsWith(today));
  
  const completed = todayPatients.filter(p => p.status === PatientStatus.COMPLETED).length;
  const inProgress = todayPatients.filter(p => p.status === PatientStatus.IN_PROGRESS).length;
  const waiting = todayPatients.filter(p => p.status === PatientStatus.WAITING).length;
  const total = todayPatients.length;
  
  const progressPercent = total > 0 ? (completed / total) * 100 : 0;
  const patientsNeedingFiles = patients.filter(p => p.files.length === 0).length;

  const [activeUsers, setActiveUsers] = useState<{name: string, role: Role, id: string}[]>([]);

  useEffect(() => {
    const checkActiveUsers = () => {
      const active: {name: string, role: Role, id: string}[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(HEARTBEAT_PREFIX)) {
          const timestamp = parseInt(localStorage.getItem(key) || '0');
          // المستخدم يعتبر نشطاً إذا تم تحديث حالته في آخر 15 ثانية
          if (Date.now() - timestamp < 15000) {
            const parts = key.replace(HEARTBEAT_PREFIX, '').split('_');
            const roleStr = parts[0];
            const name = parts[1];
            const id = parts[2] || 'unknown';
            
            // استبعاد المستخدم الحالي من القائمة لعرض الآخرين فقط
            if (name !== currentUser.name) {
              active.push({ name, role: roleStr as Role, id });
            }
          }
        }
      }
      setActiveUsers(active);
    };

    checkActiveUsers();
    const interval = setInterval(checkActiveUsers, 5000);
    return () => clearInterval(interval);
  }, [currentUser]);

  return (
    <div className="space-y-6 animate-fadeIn max-w-5xl mx-auto pb-8">
      {/* الترحيب وحالة المستخدم الحالي */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-50 rounded-full -mr-16 -mt-16 opacity-40"></div>
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            مرحباً {isDoctor ? 'دكتور' : 'يا'} {currentUser.name.split(' ')[0]} 👋
          </h2>
          <div className="flex items-center gap-3 mt-3">
            <span className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full border border-green-100">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider">متصل الآن</span>
            </span>
            <p className="text-slate-500 text-xs font-bold">النظام جاهز لاستقبال الحالات</p>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-start md:items-end gap-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">الفريق المتواجد حالياً</span>
          <div className="flex items-center gap-2">
            {activeUsers.length > 0 ? (
              <div className="flex -space-x-3 space-x-reverse">
                {activeUsers.map((user, idx) => (
                  <div 
                    key={idx} 
                    className={`w-12 h-12 rounded-2xl border-4 border-white flex items-center justify-center text-xs font-black shadow-md relative group transition-all hover:-translate-y-1 hover:z-20 ${
                      user.role === Role.DOCTOR ? 'bg-teal-600 text-white' : 'bg-slate-800 text-white'
                    }`}
                  >
                    {user.name.charAt(0)}
                    <span className="absolute -bottom-1 -left-1 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white shadow-sm"></span>
                    
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-3 right-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 z-50">
                      <div className="bg-slate-900 text-white text-[10px] py-2 px-3 rounded-xl whitespace-nowrap shadow-2xl">
                        <p className="font-black">{user.name}</p>
                        <p className="opacity-70 font-bold">{user.role === Role.DOCTOR ? 'طبيب' : 'مساعد'}</p>
                      </div>
                      <div className="w-2 h-2 bg-slate-900 rotate-45 mx-auto -mt-1"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-2 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 italic">أنت الوحيد المتصل حالياً</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* إنجاز العمل اليوم */}
        <section className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 relative overflow-hidden flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="font-black text-slate-900 text-lg">إنجاز العمل اليوم</h3>
                <p className="text-xs text-slate-500 font-bold">متابعة سير الحالات في العيادة</p>
              </div>
              <div className="text-left">
                <span className="text-teal-700 font-black text-3xl">{Math.round(progressPercent)}%</span>
              </div>
            </div>
            
            <div className="w-full bg-slate-100 h-4 rounded-full mb-8 p-1">
              <div 
                className="bg-gradient-to-l from-teal-500 to-teal-600 h-full transition-all duration-1000 ease-out rounded-full shadow-lg"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">الإجمالي</p>
                <p className="text-2xl font-black text-slate-900">{total}</p>
              </div>
              <div className="bg-teal-50/50 p-4 rounded-2xl border border-teal-100 text-center">
                <p className="text-[10px] font-black text-teal-600 uppercase mb-1">جاري</p>
                <p className="text-2xl font-black text-teal-800">{inProgress}</p>
              </div>
              <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 text-center">
                <p className="text-[10px] font-black text-amber-600 uppercase mb-1">انتظار</p>
                <p className="text-2xl font-black text-amber-800">{waiting}</p>
              </div>
            </div>
          </div>
        </section>

        {/* روابط سريعة + حالة الفريق المتواجد */}
        <section className="space-y-4">
           {/* بطاقة الفريق النشط كقائمة واضحة */}
           <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">فريق العيادة النشط</h4>
              <div className="space-y-3">
                 <div className="flex items-center justify-between p-2 rounded-xl bg-teal-50/50 border border-teal-100/50">
                    <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${currentUser.role === Role.DOCTOR ? 'bg-teal-600 text-white' : 'bg-slate-800 text-white'}`}>
                          {currentUser.name.charAt(0)}
                       </div>
                       <div>
                          <p className="text-xs font-black text-slate-900">{currentUser.name} (أنت)</p>
                          <p className="text-[8px] font-bold text-teal-600 uppercase">{currentUser.role === Role.DOCTOR ? 'طبيب' : 'مساعد'}</p>
                       </div>
                    </div>
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                 </div>
                 {activeUsers.map((user, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                       <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${user.role === Role.DOCTOR ? 'bg-teal-600 text-white' : 'bg-slate-800 text-white'}`}>
                             {user.name.charAt(0)}
                          </div>
                          <div>
                             <p className="text-xs font-black text-slate-900">{user.name}</p>
                             <p className="text-[8px] font-bold text-slate-400 uppercase">{user.role === Role.DOCTOR ? 'طبيب' : 'مساعد'}</p>
                          </div>
                       </div>
                       <span className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.4)]"></span>
                    </div>
                 ))}
              </div>
           </div>

           {!isDoctor ? (
             <>
               <Link to="/patients" className="block group">
                  <div className="bg-teal-700 p-6 rounded-[2rem] text-white shadow-xl shadow-teal-700/10 hover:-translate-y-1 transition-all">
                    <div className="flex justify-between items-center mb-4">
                      <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center"><Icons.Plus /></div>
                    </div>
                    <p className="text-xl font-bold">تسجيل مريض</p>
                    <p className="text-xs opacity-80 font-bold">إضافة حالة جديدة للقائمة</p>
                  </div>
               </Link>
             </>
           ) : (
             <div className="bg-white p-6 rounded-[2rem] border border-slate-200 h-full flex flex-col justify-center text-center space-y-4 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-teal-600"></div>
                <div className="w-16 h-16 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto shadow-inner"><Icons.Doctor /></div>
                <div>
                  <p className="font-black text-slate-900">نظام التشخيص الذكي</p>
                  <p className="text-xs text-slate-500 font-bold mt-2 leading-relaxed">استخدم الذكاء الاصطناعي لتحليل ملاحظاتك وتقديم توصيات علاجية فورية.</p>
                </div>
                <Link to="/patients" className="bg-slate-900 text-white py-3 rounded-2xl font-bold text-sm shadow-lg shadow-slate-900/10 hover:bg-slate-800 transition-colors">استعراض الحالات</Link>
             </div>
           )}
        </section>
      </div>

      {/* قائمة الحالات الحالية */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <h3 className="font-black text-slate-900">قائمة الانتظار الآن</h3>
            <span className="bg-slate-200 text-slate-700 text-[10px] font-black px-2 py-0.5 rounded-md">{todayPatients.filter(p => p.status !== PatientStatus.COMPLETED).length}</span>
          </div>
          <Link to="/patients" className="text-teal-700 text-xs font-black bg-teal-50 px-4 py-2 rounded-full hover:bg-teal-100 transition-colors">عرض كل الحالات</Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {todayPatients.filter(p => p.status !== PatientStatus.COMPLETED).slice(0, 6).map(patient => (
            <Link 
              key={patient.id} 
              to={`/patients/${patient.id}`}
              className="flex items-center justify-between p-5 bg-white rounded-3xl border border-slate-200 shadow-sm active:scale-95 hover:border-teal-200 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black transition-colors ${
                  patient.status === PatientStatus.IN_PROGRESS ? 'bg-teal-100 text-teal-800 shadow-inner' : 'bg-slate-100 text-slate-700 shadow-inner'
                }`}>
                  {patient.name.charAt(0)}
                </div>
                <div>
                  <p className="font-black text-slate-900 text-sm truncate max-w-[120px]">{patient.name}</p>
                  <p className="text-[10px] text-slate-500 font-bold mt-0.5">{patient.phone}</p>
                </div>
              </div>
              <div className={`text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                patient.status === PatientStatus.IN_PROGRESS ? 'bg-teal-100 text-teal-700 animate-pulse' : 'bg-amber-100 text-amber-700'
              }`}>
                {patient.status === PatientStatus.IN_PROGRESS ? 'بالداخل' : 'انتظار'}
              </div>
            </Link>
          ))}
          
          {todayPatients.filter(p => p.status !== PatientStatus.COMPLETED).length === 0 && (
            <div className="col-span-full text-center py-16 bg-white rounded-[2.5rem] border border-dashed border-slate-300">
              <p className="text-slate-400 font-bold text-sm">قائمة الانتظار خالية تماماً.. ممتاز! ✨</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
