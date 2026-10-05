import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { submitAdmissionEnquiry } from '../services/db';
import { Course, getPaymentFrequencyMeta } from '../types';
import imageCompression from 'browser-image-compression';
import { CheckCircle2, Loader2, Send, Camera, Upload } from 'lucide-react';

export default function AdmissionForm() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    course: '',
    message: ''
  });

  // Photo state & compression
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  // Form submission state
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let unsubCourses = () => {};

    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => ({
            id: d.id,
            title: d.data().title || d.id,
            name: d.data().title || d.id,
            slug: d.data().slug || d.id,
            category: d.data().categoryName || 'Coaching',
            duration: d.data().duration || '',
            fee: d.data().totalFee || 0,
            paymentFrequency: d.data().paymentFrequency || 'total-course',
            description: d.data().description || ''
          } as Course));
          setCourses(list);
          const urlParams = new URLSearchParams(window.location.search);
          const requestedProgram = urlParams.get('program') || urlParams.get('course');
          let matchedName = list[0]?.title || '';
          if (requestedProgram) {
            const found = list.find(c => 
              (c.title && c.title.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.slug && c.slug.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.name && c.name.toLowerCase() === requestedProgram.toLowerCase())
            );
            matchedName = found?.title || found?.name || requestedProgram;
          }
          setFormData(prev => ({
            ...prev,
            course: prev.course || matchedName
          }));
        } else {
          unsubCourses = onSnapshot(
            collection(db, 'courses'), 
            (cSnap) => {
              const cList = cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
              setCourses(cList);
              const urlParams = new URLSearchParams(window.location.search);
              const requestedProgram = urlParams.get('program') || urlParams.get('course');
              let matchedName = cList[0]?.title || cList[0]?.name || '';
              if (requestedProgram) {
                const found = cList.find(c => 
                  (c.title && c.title.toLowerCase() === requestedProgram.toLowerCase()) ||
                  (c.slug && c.slug.toLowerCase() === requestedProgram.toLowerCase()) ||
                  (c.name && c.name.toLowerCase() === requestedProgram.toLowerCase())
                );
                matchedName = found?.title || found?.name || requestedProgram;
              }
              if (cList.length > 0) {
                setFormData(prev => ({ ...prev, course: prev.course || matchedName }));
              }
            },
            (err) => {
              console.warn("Courses listener notice:", err);
            }
          );
        }
      },
      (err) => {
        console.warn("Programs listener notice:", err);
      }
    );

    return () => {
      unsubPrograms();
      unsubCourses();
    };
  }, []);

  // Handle Photo Upload with Validation and Compression (< 300KB)
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);

    // 1. File Type Check (JPG, PNG, HEIC, WEBP or generic image/*)
    const isImage = file.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name);
    if (!isImage) {
      setErrorMsg('Please upload an image file (JPG, PNG, or HEIC).');
      return;
    }

    // 2. File Size Check (Under 10MB)
    const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE_BYTES) {
      setErrorMsg('Please choose a smaller file under 10MB or take a new photo.');
      return;
    }

    setCompressing(true);

    try {
      const options = {
        maxSizeMB: 0.3, // under 300KB
        maxWidthOrHeight: 800,
        useWebWorker: true
      };

      const compressedFile = await imageCompression(file, options);

      // Convert to Base64
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
        setCompressing(false);
      };
      reader.onerror = () => {
        setErrorMsg('Failed to process uploaded image.');
        setCompressing(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Image compression error:", err);
      setErrorMsg('Failed to compress image. Please try a smaller photo.');
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const id = await submitAdmissionEnquiry({
        ...formData,
        photoBase64: photoPreview || undefined
      });
      setSuccessId(id);
      setFormData({ name: '', email: '', phone: '', course: courses[0]?.title || courses[0]?.name || '', message: '' });
      setPhotoPreview(null);
    } catch (err) {
      setErrorMsg('Failed to submit admission enquiry. Please verify your connection or try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 sm:p-10 relative overflow-hidden font-['Poppins',sans-serif]">
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full pointer-events-none"></div>
      
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
          Secure Application
        </span>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
          Online Admission Enquiry
        </h3>
        <p className="text-sm text-slate-600 mt-1">
          Fill out the form below to reserve your seat or request counseling from our academic advisors.
        </p>
      </div>

      {successId ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3 animate-in fade-in duration-300">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="text-xl font-bold text-emerald-900">Enquiry Submitted Successfully!</h4>
          <p className="text-sm text-emerald-700 max-w-md mx-auto">
            Thank you for applying to <strong className="font-semibold">ISS - Integrated Study Solutions</strong>. Our admission office will contact you within 24 hours. (Reference ID: <span className="font-mono">{successId}</span>)
          </p>
          <button 
            onClick={() => { setSuccessId(null); setPhotoPreview(null); }}
            className="mt-4 px-6 py-2.5 bg-blue-900 text-white text-xs font-semibold rounded-xl hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Submit Another Enquiry
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Full Name *
              </label>
              <input 
                type="text" 
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Muhammad Ali"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Email Address *
              </label>
              <input 
                type="email" 
                required
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                placeholder="e.g. ali@gmail.com"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Phone / WhatsApp *
              </label>
              <input 
                type="tel" 
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g. +92 300 1234567"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Select Program / Course *
              </label>
              <select 
                required
                value={formData.course}
                onChange={e => setFormData({ ...formData, course: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              >
                {courses.map(c => {
                  const freqMeta = getPaymentFrequencyMeta(c.paymentFrequency);
                  const feeStr = c.fee ? ` · PKR ${Number(c.fee).toLocaleString()} ${freqMeta.key !== 'total-course' ? freqMeta.suffix : '(Full Course)'}` : '';
                  return (
                    <option key={c.id} value={c.name}>
                      {c.name} ({c.category}{feeStr})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Passport Photo Upload Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
            <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider">
              Passport Size Photo (Optional for Enquiry)
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="w-24 h-28 rounded-xl border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center overflow-hidden shrink-0 relative shadow-xs">
                {photoPreview ? (
                  <img src={photoPreview} alt="Passport Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-2">
                    <Camera className="w-6 h-6 text-slate-400 mx-auto mb-1" />
                    <span className="text-[10px] text-slate-500 font-medium">No Photo</span>
                  </div>
                )}
                {compressing && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-[10px] font-bold gap-1 p-1 text-center">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> Compressing...
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <label className="inline-block cursor-pointer">
                  <span className="sr-only">Upload Passport Photo</span>
                  <input 
                    type="file" 
                    accept="image/png, image/jpeg, image/jpg, image/heic, image/*" 
                    onChange={handlePhotoUpload}
                    className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-900 file:text-white hover:file:bg-blue-800 file:cursor-pointer cursor-pointer" 
                  />
                </label>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Take a new photo or choose one from your gallery/files. Max size: 10MB. Accepted formats: JPG, PNG, HEIC.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Additional Message or Questions (Optional)
            </label>
            <textarea 
              rows={3}
              value={formData.message}
              onChange={e => setFormData({ ...formData, message: e.target.value })}
              placeholder="Mention any specific shift preference or queries..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
            ></textarea>
          </div>

          <button 
            type="submit" 
            disabled={submitting || compressing}
            className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-base disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Submitting Enquiry...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" /> Submit Admission Enquiry
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
