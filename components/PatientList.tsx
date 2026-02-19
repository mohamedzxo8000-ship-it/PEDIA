
import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Patient, PatientStatus, Role, User } from '../types';
import { Icons } from '../constants';
import { formatPhoneNumber } from '../utils';

interface PatientListProps {
  patients: Patient[];
  onAdd: (p: any) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, s: PatientStatus) => void;
  role: Role;
  currentUser: User;
}

type DateFilterType = 'TODAY' | 'WEEK' | 'MONTH' | 'ALL';

interface FormErrors {
  name?: string;
  age?: string;
  phone?: string;
  notes?: string;
}

const PatientList: React.FC<PatientListProps> = ({ patients, onAdd, onDelete, onStatusChange, role, currentUser }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({ 
    name: '', 
    age: '', 
    phone: '', 
    notes: '',
    assignedDoctor: currentUser.role === Role.DOCTOR ? currentUser.name : ''
  });

  const [errors, setErrors] = useState<FormErrors>({});
  
  const [statusFilter, setStatusFilter] = useState<PatientStatus | 'ALL'>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilterType>('ALL');
  const [doctorFilter, setDoctorFilter] = useState<string>('ALL');

  const missingFilesFilter = searchParams.get('missingFiles') === 'true';

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const uniqueDoctors = useMemo(() => {
    const doctors = patients
      .map(p => p.assignedDoctor)
      .filter((d): d is string => !!d);
    return Array.from(new Set(doctors)).sort();
  }, [patients]);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.name.trim()) newErrors.name = 'يرجى إدخال اسم المريض';
    else if (formData.name.length < 3) newErrors.name = 'الاسم يجب أن يكون 3 أحرف على الأقل';

    if (!formData.age) newErrors.age = 'يرجى إدخال السن';
    else if (parseInt(formData.age) <= 0 || parseInt(formData.age) > 120) newErrors.age = 'يرجى إدخال سن منطقي';

    if (!formData.phone.trim()) newErrors.phone = 'يرجى إدخال رقم الهاتف';
    else if (!/^\d{11}$/.test(formData.phone)) newErrors.phone = 'رقم الهاتف يجب أن يتكون من 11 رقماً';

    if (!formData.notes.trim()) newErrors.notes = 'يرجى إدخال شكوى المريض';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    onAdd({
      name: formData.name,
      age: parseInt(formData.age),
      phone: formData.phone,
      notes: formData.notes,
      assignedDoctor: formData.assignedDoctor || 'غير محدد'
    });

    setFormData({ 
      name: '', 
      age: '', 
      phone: '', 
      notes: '', 
      assignedDoctor: currentUser.role === Role.DOCTOR ? currentUser.name : '' 
    });
    setErrors({});
    setShowAdd(false);
    setSuccessMessage('تمت إضافة المريض بنجاح ✅');
  };

  const handlePatientDelete = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm('هل أنت متأكد من حذف هذه الحالة نهائياً؟')) {
      onDelete(id);
    }
  };

  const clearSpecialFilters = () => {
    setSearchParams({});
  };

  const filteredPatients = patients.filter(p => {
    const patientDate = new Date(p.createdAt);
    const now = new Date();
    
    let matchesDate = true;
    if (dateFilter === 'TODAY') {
      matchesDate = patientDate.toDateString() === now.toDateString();
    } else if (dateFilter === 'WEEK') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      matchesDate = patientDate >= weekAgo;
    } else if (dateFilter === 'MONTH') {
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      matchesDate = patientDate >= monthAgo;
    }

    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    const matchesSearch = p.name.includes(search) || p.phone.includes(search);
    const matchesMissingFiles = !missingFilesFilter || p.files.length === 0;
    const matchesDoctor = doctorFilter === 'ALL' || p.assignedDoctor === doctorFilter;
    
    return matchesStatus && matchesSearch && matchesMissingFiles && matchesDate && matchesDoctor;
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Success Toast */}
      {successMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] animate-slideUp">
          <div className="bg-teal-700 text-white px-8 py-3 rounded-full shadow-2xl font-black text-sm flex items-center gap-3 border-2 border-white/20">
            <span>{successMessage}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black text-slate-900 underline decoration-teal-400 decoration-4 underline-offset-8">
              {missingFilesFilter ? 'حالات تحتاج لمرفقات' : 'قائمة الحالات'}
            </h2>
            {missingFilesFilter && (
              <button 
                onClick={clearSpecialFilters}
                className="bg-amber-100 text-amber-700 text-[10px] font-black px-3 py-1 rounded-full hover:bg-amber-200 transition-colors"
              >
                إلغاء الفلتر ✕
              </button>
            )}
          </div>
          <button 
            onClick={() => setShowAdd(true)}
            className="md:hidden flex items-center justify-center w-12 h-12 bg-teal-700 text-white rounded-2xl shadow-lg active:scale-95 transition-all"
          >
            <Icons.Plus />
          </button>
        </div>
        
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </div>
            <input 
              type="text"
              placeholder="ابحث بالاسم أو الهاتف..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 pl-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm outline-none focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 text-sm font-bold text-slate-800 placeholder:text-slate-400 transition-all"
            />
          </div>
          
          <div className="flex gap-2 flex-wrap md:flex-nowrap">
            <select 
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              className="flex-1 md:w-40 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold shadow-sm outline-none cursor-pointer focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 text-slate-800"
            >
              <option value="ALL">كل الأطباء</option>
              {uniqueDoctors.map(doc => (
                <option key={doc} value={doc}>{doc}</option>
              ))}
            </select>

            <select 
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilterType)}
              className="flex-1 md:w-36 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold shadow-sm outline-none cursor-pointer focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 text-slate-800"
            >
              <option value="ALL">كل الأوقات</option>
              <option value="TODAY">اليوم</option>
              <option value="WEEK">آخر ٧ أيام</option>
              <option value="MONTH">آخر ٣٠ يوم</option>
            </select>

            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="flex-1 md:w-36 bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold shadow-sm outline-none cursor-pointer focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 text-slate-800"
            >
              <option value="ALL">كل الحالات</option>
              <option value={PatientStatus.WAITING}>انتظار</option>
              <option value={PatientStatus.IN_PROGRESS}>جاري الكشف</option>
              <option value={PatientStatus.COMPLETED}>تم الانتهاء</option>
            </select>

            <button 
              onClick={() => setShowAdd(true)}
              className="hidden md:flex items-center gap-2 bg-teal-700 text-white px-6 py-3 rounded-2xl font-black hover:bg-teal-800 transition-all shadow-md active:scale-95"
            >
              <Icons.Plus />
              <span>إضافة مريض</span>
            </button>
          </div>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[150] p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-[3rem] w-full max-w-lg shadow-2xl relative my-auto border border-white/20 animate-slideUp">
             <div className="absolute top-0 left-0 w-full h-3 bg-teal-700"></div>
             
             <div className="p-8 md:p-10">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black text-slate-900">تسجيل مريض جديد</h3>
                  <button onClick={() => setShowAdd(false)} className="p-2 bg-slate-100 rounded-full text-slate-400 hover:text-red-500 transition-colors">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name Input */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-600 pr-2 uppercase tracking-widest flex justify-between">
                      <span>الاسم بالكامل</span>
                      {errors.name && <span className="text-red-500 normal-case">{errors.name}</span>}
                    </label>
                    <input 
                      value={formData.name} 
                      onChange={e => {
                        setFormData({...formData, name: e.target.value});
                        if (errors.name) setErrors({...errors, name: undefined});
                      }} 
                      className={`w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border transition-all font-bold text-slate-800 outline-none ${
                        errors.name ? 'border-red-300 ring-4 ring-red-500/10' : 'border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500'
                      }`} 
                      placeholder="مثال: أحمد محمود علي" 
                    />
                  </div>

                  {/* Age & Phone Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-600 pr-2 uppercase tracking-widest flex justify-between">
                        <span>السن</span>
                        {errors.age && <span className="text-red-500 normal-case">{errors.age}</span>}
                      </label>
                      <input 
                        type="number" 
                        value={formData.age} 
                        onChange={e => {
                          setFormData({...formData, age: e.target.value});
                          if (errors.age) setErrors({...errors, age: undefined});
                        }} 
                        className={`w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border transition-all font-bold text-slate-800 outline-none ${
                          errors.age ? 'border-red-300 ring-4 ring-red-500/10' : 'border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500'
                        }`} 
                        placeholder="30" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-600 pr-2 uppercase tracking-widest flex justify-between">
                        <span>رقم الهاتف</span>
                        {errors.phone && <span className="text-red-500 normal-case">{errors.phone}</span>}
                      </label>
                      <input 
                        value={formData.phone} 
                        onChange={e => {
                          setFormData({...formData, phone: e.target.value});
                          if (errors.phone) setErrors({...errors, phone: undefined});
                        }} 
                        className={`w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border transition-all font-bold text-slate-800 outline-none ${
                          errors.phone ? 'border-red-300 ring-4 ring-red-500/10' : 'border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500'
                        }`} 
                        placeholder="01xxxxxxxxx" 
                      />
                    </div>
                  </div>

                  {/* Doctor Input */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-600 pr-2 uppercase tracking-widest">الطبيب المعالج</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-5 flex items-center text-slate-400"><Icons.Doctor /></div>
                      <input 
                        value={formData.assignedDoctor} 
                        onChange={e => setFormData({...formData, assignedDoctor: e.target.value})} 
                        className="w-full pr-14 pl-6 py-4 rounded-[1.5rem] bg-slate-50 border border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 outline-none transition-all font-bold text-slate-800" 
                        placeholder="اسم الدكتور المسؤول..." 
                      />
                    </div>
                  </div>

                  {/* Notes Area */}
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-600 pr-2 uppercase tracking-widest flex justify-between">
                      <span>شكوى المريض / ملاحظات</span>
                      {errors.notes && <span className="text-red-500 normal-case">{errors.notes}</span>}
                    </label>
                    <textarea 
                      value={formData.notes} 
                      onChange={e => {
                        setFormData({...formData, notes: e.target.value});
                        if (errors.notes) setErrors({...errors, notes: undefined});
                      }} 
                      className={`w-full px-6 py-4 rounded-[1.5rem] bg-slate-50 border transition-all font-bold text-slate-800 outline-none h-32 resize-none ${
                        errors.notes ? 'border-red-300 ring-4 ring-red-500/10' : 'border-slate-100 focus:bg-white focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500'
                      }`} 
                      placeholder="صف بالتفصيل حالة المريض حالياً..."
                    ></textarea>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button type="submit" className="flex-1 bg-teal-700 text-white py-5 rounded-[1.5rem] font-black hover:bg-teal-800 shadow-xl shadow-teal-700/20 active:scale-95 transition-all order-1 sm:order-2">
                      تأكيد وتسجيل المريض
                    </button>
                    <button type="button" onClick={() => setShowAdd(false)} className="flex-1 bg-slate-100 text-slate-700 py-5 rounded-[1.5rem] font-bold hover:bg-slate-200 transition-all order-2 sm:order-1">
                      إلغاء
                    </button>
                  </div>
                </form>
             </div>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {filteredPatients.map(patient => (
          <div key={patient.id} className="bg-white p-5 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5 transition-all hover:shadow-xl hover:border-teal-200 group relative overflow-hidden">
            <div className="flex items-center gap-4 w-full relative z-10">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg transition-colors shadow-sm ${
                patient.status === PatientStatus.COMPLETED ? 'bg-green-100 text-green-700' :
                patient.status === PatientStatus.IN_PROGRESS ? 'bg-teal-100 text-teal-700' :
                'bg-amber-100 text-amber-700'
              }`}>
                {patient.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-black text-slate-900 truncate">{patient.name}</h4>
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-black uppercase tracking-wider ${
                    patient.status === PatientStatus.COMPLETED ? 'bg-green-100 text-green-800' :
                    patient.status === PatientStatus.IN_PROGRESS ? 'bg-teal-100 text-teal-800' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {patient.status === PatientStatus.COMPLETED ? 'مكتمل' :
                     patient.status === PatientStatus.IN_PROGRESS ? 'بالداخل' : 'انتظار'}
                  </span>
                  {patient.files.length === 0 && (
                    <span className="text-[8px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full font-black border border-red-100">تحتاج ملفات</span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs font-black text-slate-600 mt-1">
                  <span>{patient.age} سنة</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                  <span className="font-bold text-teal-700">{formatPhoneNumber(patient.phone)}</span>
                  <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                  <span className="text-[10px] opacity-70">د. {patient.assignedDoctor}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto border-t border-slate-50 md:border-t-0 pt-4 md:pt-0 relative z-10">
              <Link to={`/patients/${patient.id}`} className="flex-1 md:flex-none text-center bg-teal-700 text-white px-6 py-3 rounded-2xl font-black text-sm shadow-sm hover:bg-teal-800 active:scale-95 transition-all">
                فتح الملف
              </Link>
              
              <select 
                value={patient.status}
                onChange={(e) => onStatusChange(patient.id, e.target.value as PatientStatus)}
                className="flex-1 md:flex-none bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold outline-none cursor-pointer focus:ring-4 focus:ring-teal-500/10 focus:border-teal-500 text-slate-800 transition-all"
              >
                <option value={PatientStatus.WAITING}>انتظار</option>
                <option value={PatientStatus.IN_PROGRESS}>بالداخل</option>
                <option value={PatientStatus.COMPLETED}>مكتمل</option>
              </select>

              <button 
                onClick={(e) => handlePatientDelete(patient.id, e)}
                className="p-3 text-slate-400 hover:text-red-600 transition-colors rounded-2xl bg-slate-50 hover:bg-red-50 border border-transparent hover:border-red-100"
                title="حذف الحالة"
              >
                <Icons.Trash />
              </button>
            </div>
          </div>
        ))}
        {filteredPatients.length === 0 && (
          <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-slate-200">
             <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                <Icons.Patient />
             </div>
            <p className="text-slate-500 font-black text-lg">لم نعثر على أي حالات تطابق الفلاتر.</p>
            <p className="text-slate-400 font-bold mt-2">تأكد من كتابة الاسم بشكل صحيح أو تغيير خيارات التصفية.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientList;
