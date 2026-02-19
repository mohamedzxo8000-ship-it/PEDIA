
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Patient, Role, MedicalFile } from '../types';
import { Icons } from '../constants';
import { summarizePatientProgress } from '../geminiService';
import { formatPhoneNumber } from '../utils';

interface PatientDetailProps {
  patients: Patient[];
  onUpdate: (id: string, diagnosis: string, newFiles: MedicalFile[], deletedIndices?: number[]) => void;
  role: Role;
}

const MAX_FILE_SIZE_MB = 5;
const MAX_TOTAL_FILES = 12;

const PatientDetail: React.FC<PatientDetailProps> = ({ patients, onUpdate, role }) => {
  const { id } = useParams<{ id: string }>();
  const patient = patients.find(p => p.id === id);
  
  const [activeTab, setActiveTab] = useState<'info' | 'medical'>('info');
  const [diagnosis, setDiagnosis] = useState(patient?.diagnosis || '');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [newFiles, setNewFiles] = useState<MedicalFile[]>([]);
  const [deletedIndices, setDeletedIndices] = useState<number[]>([]);
  const [previewFile, setPreviewFile] = useState<MedicalFile | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (patient) {
      setDiagnosis(patient.diagnosis || '');
      setDeletedIndices([]);
      setNewFiles([]);
      setUploadError(null);
    }
  }, [patient]);

  if (!patient) return <div className="p-8 text-center text-slate-700 font-black">الحالة غير موجودة</div>;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentTotalCount = (patient.files.length - deletedIndices.length) + newFiles.length;
    if (currentTotalCount + files.length > MAX_TOTAL_FILES) {
      setUploadError(`لا يمكن رفع أكثر من ${MAX_TOTAL_FILES} ملفات لكل حالة.`);
      return;
    }

    const filePromises: Promise<MedicalFile | null>[] = Array.from(files).map(file => {
      return new Promise<MedicalFile | null>((resolve) => {
        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
          console.warn(`File ${file.name} is too large.`);
          resolve(null);
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => resolve({ 
          name: file.name, 
          type: file.type, 
          data: reader.result as string 
        });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    });

    const results = await Promise.all(filePromises);
    const validFiles = results.filter((f): f is MedicalFile => f !== null);
    
    if (validFiles.length < files.length) {
      setUploadError(`بعض الملفات تتجاوز ${MAX_FILE_SIZE_MB} ميجابايت وتم تجاهلها.`);
    }

    setNewFiles(prev => [...prev, ...validFiles]);
    e.target.value = '';
  };

  const handleGenerateAi = async () => {
    if (!patient.notes && !diagnosis) return;
    setLoadingAi(true);
    try {
      const summary = await summarizePatientProgress(`شكوى المريض: ${patient.notes}\nتشخيص الطبيب: ${diagnosis}`);
      setAiSummary(summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAi(false);
    }
  };

  const removeExistingFile = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('هل تريد جدولة حذف هذا المرفق؟ سيتم الحذف عند الحفظ.')) {
        setDeletedIndices(prev => [...prev, idx]);
    }
  };

  const restoreExistingFile = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletedIndices(prev => prev.filter(i => i !== idx));
  };

  const removeNewFile = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setNewFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const saveChanges = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      // محاكاة تأخير بسيط للتغذية الراجعة البصرية
      await new Promise(r => setTimeout(r, 1000));
      onUpdate(patient.id, diagnosis, newFiles, deletedIndices);
      setNewFiles([]);
      setDeletedIndices([]);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('حدث خطأ أثناء الحفظ، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSaving(false);
    }
  };

  const isDoctor = role === Role.DOCTOR;

  const FileCard = ({ file, isDeleted, isNew, index, onDelete, onRestore }: { 
    file: MedicalFile, 
    isDeleted?: boolean, 
    isNew?: boolean, 
    index: number,
    onDelete: (idx: number, e: React.MouseEvent) => void,
    onRestore?: (idx: number, e: React.MouseEvent) => void
  }) => {
    const isImage = file.type.startsWith('image');
    const isPdf = file.type.includes('pdf');

    return (
      <div 
        onClick={() => !isDeleted && setPreviewFile(file)}
        className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all cursor-pointer group shadow-sm ${
          isDeleted 
            ? 'border-red-200 bg-red-50 grayscale opacity-40' 
            : isNew 
              ? 'border-teal-200 bg-teal-50 animate-pulse' 
              : 'border-slate-100 bg-slate-50 hover:border-teal-400 hover:shadow-md'
        }`}
      >
        {isImage ? (
          <img src={file.data} className="w-full h-full object-cover" alt={file.name} loading="lazy" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 gap-2">
            <div className={`transition-transform group-hover:scale-110 ${isPdf ? 'text-red-500' : 'text-slate-400'}`}>
              {isPdf ? <Icons.FilePdf /> : <Icons.FileGeneric />}
            </div>
            <div className="text-center w-full px-1">
              <span className={`text-[10px] font-black block uppercase tracking-tighter ${isPdf ? 'text-red-600' : 'text-slate-600'}`}>
                {isPdf ? 'PDF' : 'ملف'}
              </span>
              <p className="text-[8px] font-bold text-slate-400 truncate w-full mt-0.5">
                {file.name}
              </p>
            </div>
          </div>
        )}

        {isDeleted && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-500/10 z-10">
            <span className="bg-red-600 text-white text-[8px] font-black px-2 py-0.5 rounded-full shadow-sm transform -rotate-12">
              سيتم الحذف
            </span>
          </div>
        )}

        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
          {isDeleted ? (
            <button 
              onClick={(e) => onRestore?.(index, e)}
              className="p-1.5 bg-green-600 text-white rounded-lg shadow-sm hover:scale-110 transition-transform"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
          ) : (
            <button 
              onClick={(e) => onDelete(index, e)}
              className="p-1.5 bg-red-600 text-white rounded-lg shadow-sm hover:scale-110 transition-transform"
            >
              <Icons.Trash />
            </button>
          )}
        </div>
        
        {isImage && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/40 backdrop-blur-[2px] p-1.5 translate-y-full group-hover:translate-y-0 transition-transform z-20">
            <p className="text-[8px] font-bold text-white truncate text-center">{file.name}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto animate-fadeIn pb-24">
      {previewFile && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md animate-fadeIn" onClick={() => setPreviewFile(null)}>
          <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <button onClick={() => setPreviewFile(null)} className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-black transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
            <div className="p-6">
              {previewFile.type.startsWith('image') ? (
                <img src={previewFile.data} className="max-w-full max-h-[70vh] object-contain rounded-xl" alt={previewFile.name} />
              ) : (
                <div className="w-full py-20 px-10 text-center space-y-4">
                  <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto ${previewFile.type.includes('pdf') ? 'bg-red-50 text-red-500' : 'bg-slate-50 text-slate-400'}`}>
                    {previewFile.type.includes('pdf') ? <Icons.FilePdf /> : <Icons.FileGeneric />}
                  </div>
                  <h4 className="font-black text-slate-900">{previewFile.name}</h4>
                  <p className="text-sm text-slate-500">هذا الملف ليس صورة، يمكنك تحميله لمراجعته خارج التطبيق.</p>
                </div>
              )}
              <div className="mt-6 flex justify-between items-center border-t pt-4">
                <span className="text-xs font-black text-slate-500">{previewFile.name}</span>
                <a href={previewFile.data} download={previewFile.name} className="bg-teal-700 text-white px-6 py-2 rounded-xl text-xs font-black hover:bg-teal-800 transition-colors">تحميل الملف</a>
              </div>
            </div>
          </div>
        </div>
      )}

      <header className="flex items-center justify-between mb-8 gap-4 px-2">
        <div className="flex items-center gap-4">
          <Link to="/patients" className="p-3 bg-white hover:bg-slate-100 rounded-2xl shadow-sm text-slate-700 border border-slate-200 transition-all active:scale-90">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </Link>
          <div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 truncate max-w-[150px] md:max-w-none">{patient.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-black text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">كود: {patient.id}</span>
              <span className="text-[10px] font-black text-slate-500">{new Date(patient.createdAt).toLocaleDateString('ar-EG')}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {saveSuccess && (
            <span className="hidden md:inline-flex items-center gap-2 text-green-600 text-xs font-black animate-fadeIn">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              تم الحفظ بنجاح
            </span>
          )}
          <button 
            onClick={saveChanges} 
            disabled={isSaving}
            className={`relative flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl font-black text-sm shadow-xl transition-all active:scale-95 ${
              isSaving 
                ? 'bg-teal-600/50 cursor-not-allowed text-white/80' 
                : 'bg-teal-700 text-white shadow-teal-700/20 hover:bg-teal-800'
            }`}
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>جاري الحفظ...</span>
              </>
            ) : (
              <span>تأكيد وحفظ</span>
            )}
          </button>
        </div>
      </header>

      <div className="flex p-1 bg-slate-200/50 rounded-2xl mb-8 md:hidden backdrop-blur-sm">
        <button onClick={() => setActiveTab('info')} className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${activeTab === 'info' ? 'bg-white shadow-md text-teal-700' : 'text-slate-600'}`}>البيانات</button>
        <button onClick={() => setActiveTab('medical')} className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${activeTab === 'medical' ? 'bg-white shadow-md text-teal-700' : 'text-slate-600'}`}>التقرير</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className={`${activeTab === 'info' ? 'block' : 'hidden'} md:block md:col-span-1 space-y-6`}>
          <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm relative">
            <h3 className="font-black text-slate-900 mb-6 flex items-center gap-2 text-sm border-b border-slate-50 pb-4">
              <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600"><Icons.Patient /></div>
              بيانات الحالة
            </h3>
            <div className="space-y-4 text-xs font-bold">
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100/50">
                <span className="text-slate-500">العمر</span>
                <span className="text-slate-900 font-black">{patient.age} سنة</span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100/50">
                <span className="text-slate-500">رقم الهاتف</span>
                <span className="text-teal-700 font-black">{formatPhoneNumber(patient.phone)}</span>
              </div>
              <div className="pt-2">
                <span className="text-slate-500 block mb-2 px-1">الشكوى الأولية:</span>
                <p className="text-slate-800 font-bold bg-amber-50/30 p-4 rounded-2xl border border-amber-100/50 leading-relaxed italic">
                  "{patient.notes}"
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
            <h3 className="font-black text-slate-900 mb-6 flex items-center gap-2 text-sm border-b border-slate-50 pb-4">
              <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600"><Icons.File /></div>
              الأشعة والملفات
            </h3>
            <div className="space-y-4">
              {uploadError && (
                <div className="p-3 bg-red-50 text-red-600 text-[10px] font-black rounded-xl border border-red-100 animate-shake">
                  {uploadError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                {patient.files.map((f, i) => (
                  <FileCard 
                    key={`existing-${i}`} 
                    file={f} 
                    index={i} 
                    isDeleted={deletedIndices.includes(i)} 
                    onDelete={removeExistingFile} 
                    onRestore={restoreExistingFile} 
                  />
                ))}
                {newFiles.map((f, i) => (
                  <FileCard 
                    key={`new-${i}`} 
                    file={f} 
                    index={i} 
                    isNew={true} 
                    onDelete={removeNewFile} 
                  />
                ))}
              </div>
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-teal-100 rounded-3xl p-6 cursor-pointer hover:bg-teal-50 transition-all group">
                <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center text-teal-600 shadow-sm"><Icons.Upload /></div>
                <span className="text-[10px] font-black text-teal-800">إضافة مرفقات</span>
                <input type="file" multiple className="hidden" onChange={handleFileUpload} accept="image/*,application/pdf" />
              </label>
              <p className="text-[9px] text-slate-400 font-bold text-center">بحد أقصى {MAX_FILE_SIZE_MB} ميجا للملف</p>
            </div>
          </div>
        </div>

        <div className={`${activeTab === 'medical' ? 'block' : 'hidden'} md:block md:col-span-2 space-y-6`}>
          <div className="bg-white p-6 md:p-10 rounded-[2.5rem] border border-slate-200 shadow-sm relative overflow-hidden h-full">
            <div className="absolute top-0 right-0 w-2 h-full bg-teal-600"></div>
            <h3 className="font-black text-slate-900 mb-8 flex items-center justify-between">
              <span className="flex items-center gap-3">التقرير الطبي والتوصيات</span>
              {isDoctor && (
                <button 
                  onClick={handleGenerateAi} 
                  disabled={loadingAi || isSaving} 
                  className="text-[10px] bg-slate-900 text-white px-5 py-2.5 rounded-full font-black hover:shadow-xl transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {loadingAi ? 'جاري التحليل...' : <><Icons.Cloud /> تحليل الحالة ذكياً</>}
                </button>
              )}
            </h3>
            
            {aiSummary && (
              <div className="mb-8 bg-slate-50 p-6 rounded-3xl border-r-8 border-teal-600 animate-slideDown shadow-sm">
                <p className="text-[10px] font-black text-teal-600 uppercase tracking-widest mb-3 flex justify-between items-center">
                  <span>رؤية الذكاء الاصطناعي ✨</span>
                  <button onClick={() => setAiSummary(null)} className="text-slate-400 hover:text-red-500 transition-colors">✕</button>
                </p>
                <div className="text-sm text-slate-800 font-bold whitespace-pre-wrap leading-relaxed">{aiSummary}</div>
              </div>
            )}

            <textarea 
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              disabled={!isDoctor || isSaving}
              className={`w-full h-[32rem] p-8 rounded-3xl border text-sm font-bold leading-relaxed transition-all shadow-inner outline-none resize-none ${
                isDoctor ? 'border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-teal-500/5 text-slate-900' : 'border-slate-100 bg-slate-100 text-slate-700 opacity-80'
              }`}
              placeholder={isDoctor ? "اكتب تفاصيل الكشف والتمارين الموصى بها..." : "في انتظار كتابة الطبيب للتقرير..."}
            ></textarea>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDetail;
