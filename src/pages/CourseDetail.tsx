import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getProgramBySlug, getBatchesByProgram } from '../services/programService';
import { getCourseBySlug, getFaculty, getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { generateCourseDetailPdf } from '../utils/courseDetailPdfGenerator';
import { 
  CoachingProgram, 
  ProgramBatch, 
  FacultyMember, 
  Course, 
  FeeItem, 
  SubjectCurriculum, 
  CourseBook,
  AcademySettings,
  getPaymentFrequencyMeta 
} from '../types';
import { 
  Clock, BookOpen, UserCheck, CheckCircle2, 
  ArrowLeft, Calendar, ShieldCheck, Phone, Users, Sparkles, Loader2, CreditCard,
  Receipt, BookMarked, ListChecks, Award, FileText, Check, HelpCircle, Info,
  Printer, Download, Calculator, ChevronRight, GraduationCap, School, X, Share2, MapPin, Mail
} from 'lucide-react';

export default function CourseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [program, setProgram] = useState<CoachingProgram | null>(null);
  const [legacyCourse, setLegacyCourse] = useState<Course | null>(null);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [facultyMembers, setFacultyMembers] = useState<FacultyMember[]>([]);
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'fee' | 'curriculum' | 'books' | 'eligibility' | 'batches' | 'faculty'>('fee');

  // Print & Document Modal State
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!slug) return;
      setLoading(true);

      try {
        const [prog, allFaculty, academySettings] = await Promise.all([
          getProgramBySlug(slug),
          getFaculty(),
          getSettings()
        ]);

        if (academySettings) {
          setSettings({ ...DEFAULT_ACADEMY_SETTINGS, ...academySettings });
        }

        if (prog) {
          setProgram(prog);
          // Load batches for this program
          const batchList = await getBatchesByProgram(prog.id);
          setBatches(batchList.filter(b => b.isActive));

          // Filter matching faculty
          if (prog.facultyIds && prog.facultyIds.length > 0) {
            const matched = allFaculty.filter(f => prog.facultyIds.includes(f.id));
            setFacultyMembers(matched.length > 0 ? matched : allFaculty.slice(0, 3));
          } else {
            setFacultyMembers(allFaculty.slice(0, 3));
          }
        } else {
          // Fallback check legacy course
          const legacy = await getCourseBySlug(slug);
          setLegacyCourse(legacy);
          setFacultyMembers(allFaculty.slice(0, 2));
        }
      } catch (err) {
        console.error("Error loading program details:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-slate-500 gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-9 h-9 text-blue-900 animate-spin" />
        <p className="text-sm font-semibold">Loading program curriculum, syllabus &amp; fee structure...</p>
      </div>
    );
  }

  const title = program?.title || legacyCourse?.title || legacyCourse?.name || 'Academic Program';
  const category = program?.categoryName || legacyCourse?.category || 'Coaching Program';
  const description = program?.description || legacyCourse?.description || '';
  const duration = program?.duration || legacyCourse?.duration || 'Course Duration on Request';
  const paymentFrequency = program?.paymentFrequency || (legacyCourse as any)?.paymentFrequency || 'total-course';
  const freqMeta = getPaymentFrequencyMeta(paymentFrequency);
  
  const totalAmount = program?.totalFee ?? (typeof legacyCourse?.fee === 'number' ? legacyCourse.fee : 35000);
  const feeDisplay = `PKR ${totalAmount.toLocaleString()}`;

  // Derived or default Fee Items
  const feeItems: FeeItem[] = (program?.feeStructure && program.feeStructure.length > 0)
    ? program.feeStructure
    : [
        {
          title: 'Academic Tuition & Daily Masterclasses',
          amount: Math.round(totalAmount * 0.75),
          periodicity: (paymentFrequency === 'total-course' ? 'one-time' : paymentFrequency) as any,
          isOptional: false,
          description: 'Comprehensive classroom instruction, daily concept workshops and tutorial discussions.'
        },
        {
          title: 'Admission, Registration & Student ID',
          amount: Math.round(totalAmount * 0.1),
          periodicity: 'one-time',
          isOptional: false,
          description: 'Official enrolment, permanent student dossier registration, ID card generation, and campus access.'
        },
        {
          title: 'Printed Study Kit, Notes & Question Bank',
          amount: Math.round(totalAmount * 0.15),
          periodicity: 'one-time',
          isOptional: false,
          description: 'Full compendium of high-yield revision books, chapter-wise problem sets, and past papers workbook.'
        }
      ];

  const feeNotes = program?.feeNotes || 
    'Merit scholarships up to 50% available on qualifying the ISS screening evaluation. 10% sibling discount applicable. Fee can be paid via easy monthly installments or lump-sum with concession.';

  // Derived or default Subjects
  let subjects: SubjectCurriculum[] = [];
  if (program?.subjects && program.subjects.length > 0) {
    subjects = program.subjects;
  } else if (program?.syllabus || legacyCourse?.syllabus) {
    const rawText = program?.syllabus || (typeof legacyCourse?.syllabus === 'string' ? legacyCourse.syllabus : (legacyCourse?.syllabus || []).join('\n'));
    const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
    subjects = lines.map((line, idx) => {
      const parts = line.split(':');
      const sName = parts[0]?.trim() || `Module ${idx + 1}`;
      const sTopics = parts[1] ? parts[1].split(',').map(t => t.trim()).filter(Boolean) : [line];
      return {
        name: sName,
        code: `MOD-0${idx + 1}`,
        totalHours: '30+ Hours',
        topics: sTopics,
        learningOutcomes: ['Complete conceptual understanding of core principles', 'Ability to solve past exam problems with high accuracy']
      };
    });
  } else {
    subjects = [
      {
        name: 'Foundational Concepts & Principles',
        code: 'CORE-101',
        totalHours: '40 Hours',
        topics: ['Core Definitions & Theory', 'Application Problems', 'Model Paper Worksheets'],
        learningOutcomes: ['Flawless conceptual foundation']
      },
      {
        name: 'Advanced Analytical & Exam Techniques',
        code: 'CORE-201',
        totalHours: '40 Hours',
        topics: ['Timed Problem Solving', 'Past 10 Years Examination Review', 'Speed Drills & Elimination Strategies'],
        learningOutcomes: ['Rapid elimination of exam distractors and high accuracy']
      }
    ];
  }

  // Derived or default Books
  const books: CourseBook[] = (program?.books && program.books.length > 0)
    ? program.books
    : [
        {
          title: `${title} High-Scorer Prep Guidebook`,
          authorOrPublisher: 'ISS Senior Academic Faculty',
          type: 'Academy Notes',
          isProvidedByAcademy: true
        },
        {
          title: 'Prescribed Provincial & Federal Board Textbooks',
          authorOrPublisher: 'Textbook Board',
          type: 'Board Book',
          isProvidedByAcademy: true
        },
        {
          title: 'Past 10 Years Solved Papers Compendium with Marking Schemes',
          authorOrPublisher: 'ISS Publications & Research Wing',
          type: 'Past Papers Solution',
          isProvidedByAcademy: true
        }
      ];

  // Derived or default Eligibility Criteria
  const eligibilityCriteria: string[] = (program?.eligibilityCriteria && program.eligibilityCriteria.length > 0)
    ? program.eligibilityCriteria
    : [
        'Minimum 60% aggregate marks in the qualifying prerequisite examination',
        'Valid academic transcript / DMC or hope certificate from school or college',
        'Compliance with age limits and physical fitness standards where applicable'
      ];

  // Derived or default Learning Outcomes
  const learningOutcomes: string[] = (program?.learningOutcomes && program.learningOutcomes.length > 0)
    ? program.learningOutcomes
    : [
        'Targeted mastery across 100% of the prescribed curriculum and question formats',
        'Substantial boost in problem-solving speed under strict examination time constraints',
        'Deep conceptual clarity to tackle unseen analytical questions with confidence',
        'Disciplined exam temperament and elimination of negative marking pitfalls'
      ];

  // Derived or default Pedagogy Methodology
  const pedagogyMethodology: string[] = (program?.pedagogyMethodology && program.pedagogyMethodology.length > 0)
    ? program.pedagogyMethodology
    : [
        'Daily 4-hour rigorous interactive lectures with digital smart-board concept illustrations',
        'Daily 20-minute rapid-fire speed quizzes at the beginning of each subject class',
        'Weekly grand Sunday mock exams structured exactly on official examination board criteria',
        'Individual error-log analysis counters where teachers debug each student\'s mistakes 1-on-1',
        'Bi-weekly academic motivation and psychological stress management counseling'
      ];

  const classScheduleDetails = program?.classScheduleDetails || 'Mon to Fri · Morning (08:30 AM - 12:30 PM) & Evening (04:00 PM - 07:30 PM)';
  const certificateAwarded = program?.certificateAwarded || 'Certificate of Academic Distinction & Exam Readiness';

  const totalTopicsCount = subjects.reduce((acc, s) => acc + (s.topics?.length || 0), 0);

  if (!program && !legacyCourse) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-32 text-center space-y-4 font-['Poppins',sans-serif]">
        <h2 className="text-3xl font-bold text-slate-900">Program Not Found</h2>
        <p className="text-slate-600">The coaching program you are looking for does not exist or has been archived.</p>
        <Link to="/courses" className="inline-block px-6 py-3 bg-blue-900 text-white font-semibold rounded-xl hover:bg-blue-800 transition-colors">
          Back to All Courses
        </Link>
      </div>
    );
  }

  // Generate Real Vector PDF
  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      await generateCourseDetailPdf({
        program,
        legacyCourse,
        feeItems,
        feeNotes,
        subjects,
        books,
        eligibilityCriteria,
        learningOutcomes,
        pedagogyMethodology,
        classScheduleDetails,
        certificateAwarded
      });
    } catch (err) {
      console.error("PDF generation failed:", err);
      // Fallback to HTML download
      handleDownloadHtmlDoc();
    } finally {
      setGeneratingPdf(false);
    }
  };

  // Robust Print Handler
  const handleOpenPrintModal = () => {
    setPrintNotice(null);
    setIsPrintModalOpen(true);
  };

  const handleTriggerBrowserPrint = () => {
    try {
      window.print();
    } catch (err) {
      console.warn("Direct browser print error:", err);
      setPrintNotice("Direct iframe printing is restricted by your browser. Please use 'Download Official PDF' below.");
    }
  };

  // Standalone HTML/PDF Document Exporter with Dynamic Academy Settings
  const handleDownloadHtmlDoc = () => {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const refNo = `ISS-PROS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const subjectsHtml = subjects.map((s, idx) => `
      <div style="margin-bottom: 14px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; background: #fafafa;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
          <div>
            <strong style="color: #0f172a; font-size: 13px;">${idx + 1}. ${s.name}</strong>
            ${s.code ? `<span style="color: #64748b; font-size: 11px; margin-left: 8px;">Code: ${s.code}</span>` : ''}
          </div>
          <span style="font-size: 11px; background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: bold;">
            ${s.totalHours || '30 Hours'}
          </span>
        </div>
        <div style="font-size: 11px; color: #334155; line-height: 1.6;">
          <strong>Topics:</strong> ${(s.topics || []).join(' • ')}
        </div>
      </div>
    `).join('');

    const feeRowsHtml = feeItems.map(item => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px 12px; font-weight: bold; color: #1e293b;">
          ${item.title}
          ${item.description ? `<div style="font-weight: normal; font-size: 10px; color: #64748b; margin-top: 2px;">${item.description}</div>` : ''}
        </td>
        <td style="padding: 10px 12px; text-align: center; text-transform: capitalize; color: #475569;">
          ${item.periodicity || 'One-time'}
        </td>
        <td style="padding: 10px 12px; text-align: center; color: #047857; font-weight: bold;">
          ${item.isOptional ? 'Optional Add-on' : 'Included'}
        </td>
        <td style="padding: 10px 12px; text-align: right; font-weight: bold; color: #0f172a;">
          PKR ${Number(item.amount).toLocaleString()}
        </td>
      </tr>
    `).join('');

    const booksHtml = books.map(b => `
      <li style="margin-bottom: 6px; font-size: 11px; color: #334155;">
        <strong>${b.title}</strong> — ${b.authorOrPublisher} 
        <span style="color: #0369a1; font-size: 10px;">(${b.type || 'Textbook'})</span>
        ${b.isProvidedByAcademy ? '<span style="color: #059669; font-weight: bold;">[Provided in Kit]</span>' : ''}
      </li>
    `).join('');

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title} - ${settings.name} Official Prospectus</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 24px;
      line-height: 1.4;
    }
    .header-banner {
      background: #0f1c3f;
      color: #ffffff;
      padding: 16px 20px;
      border-radius: 8px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 4px solid #f59e0b;
    }
    .logo-container {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-img {
      width: 64px;
      height: 64px;
      object-fit: contain;
      background: transparent;
      display: block;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: bold;
      text-transform: uppercase;
    }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
    th { background: #f8fafc; text-align: left; padding: 8px 12px; border-bottom: 2px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
    .section-title {
      font-size: 13px;
      font-weight: bold;
      color: #0f1c3f;
      border-left: 4px solid #f59e0b;
      padding-left: 8px;
      margin: 18px 0 10px 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .footer-seal {
      margin-top: 26px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 10px;
      color: #64748b;
    }
    @media print {
      body { padding: 0; }
      .no-print-btn { display: none !important; }
    }
  </style>
</head>
<body>
  <div style="text-align: right; margin-bottom: 10px;" class="no-print-btn">
    <button onclick="window.print()" style="background: #0f1c3f; color: white; border: none; padding: 8px 16px; font-weight: bold; border-radius: 6px; cursor: pointer;">
      🖨️ Print Document
    </button>
  </div>

  <div class="header-banner">
    <div class="logo-container">
      <img src="${settings.logoUrl || '/isslogo.jpg'}" alt="Logo" class="logo-img" />
      <div>
        <div style="font-size: 18px; font-weight: 900; color: #ffffff; letter-spacing: 0.5px;">
          ${settings.name || 'INTEGRATED STUDY SOLUTIONS (ISS)'}
        </div>
        <div style="font-size: 11px; color: #f59e0b; font-style: italic; margin-top: 2px;">
          ${settings.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium'}
        </div>
        <div style="font-size: 9.5px; color: #cbd5e1; margin-top: 3px;">
          <strong>Campus:</strong> ${settings.address || 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda'}
        </div>
        <div style="font-size: 9.5px; color: #cbd5e1;">
          <strong>Helpline / WhatsApp:</strong> ${settings.phone || '+92 300 5491203'} | <strong>Email:</strong> ${settings.email || 'integratedstudysolutionsinfo@gmail.com'}
        </div>
      </div>
    </div>
    <div style="text-align: right;">
      <div style="font-size: 10px; font-weight: bold; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 4px 8px; border-radius: 4px;">
        OFFICIAL BLUEPRINT
      </div>
      <div style="font-size: 10px; color: #94a3b8; margin-top: 4px;">Ref: ${refNo}</div>
      <div style="font-size: 10px; color: #94a3b8;">Date: ${today}</div>
    </div>
  </div>

  <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; margin-bottom: 14px;">
    <div style="font-size: 17px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">${title}</div>
    <div style="font-size: 11px; color: #475569; margin-bottom: 8px;">${description}</div>
    <div style="display: flex; gap: 16px; font-size: 11px; color: #1e293b; border-top: 1px solid #e2e8f0; padding-top: 8px;">
      <div><strong>Category:</strong> ${category}</div>
      <div><strong>Duration:</strong> ${duration}</div>
      <div><strong>Billing Plan:</strong> ${freqMeta.label} (${freqMeta.periodText})</div>
      <div><strong>Total Fee:</strong> <span style="color: #0f1c3f; font-weight: bold;">${feeDisplay} ${freqMeta.key !== 'total-course' ? freqMeta.suffix : ''}</span></div>
    </div>
  </div>

  <div class="section-title">1. Itemized Fee Structure &amp; Policies</div>
  <table>
    <thead>
      <tr>
        <th>Fee Component</th>
        <th style="text-align: center;">Frequency</th>
        <th style="text-align: center;">Status</th>
        <th style="text-align: right;">Amount (PKR)</th>
      </tr>
    </thead>
    <tbody>
      ${feeRowsHtml}
    </tbody>
    <tfoot>
      <tr style="border-top: 2px solid #cbd5e1; font-weight: bold; background: #f8fafc;">
        <td colspan="3" style="padding: 10px 12px;">Total Stated Investment (${freqMeta.label})</td>
        <td style="padding: 10px 12px; text-align: right; color: #0f1c3f; font-size: 13px;">${feeDisplay}</td>
      </tr>
    </tfoot>
  </table>
  <div style="font-size: 10px; color: #78350f; margin-top: 6px; padding: 6px 10px; background: #fef3c7; border: 1px solid #fde68a; border-radius: 4px;">
    <strong>Financial Terms:</strong> ${feeNotes}
  </div>

  <div class="section-title">2. Curriculum &amp; Subject Details</div>
  <div>
    ${subjectsHtml}
  </div>

  <div class="section-title">3. Prescribed Textbooks &amp; Study Materials</div>
  <ul style="margin: 0; padding-left: 20px;">
    ${booksHtml}
  </ul>

  <div class="section-title">4. Admission Prerequisites &amp; Teaching Model</div>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 11px;">
    <div style="border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; background: #fafafa;">
      <strong style="color: #0f1c3f; display: block; margin-bottom: 4px;">Eligibility Criteria:</strong>
      <ul style="margin: 0; padding-left: 16px; color: #475569;">
        ${eligibilityCriteria.map(c => `<li>${c}</li>`).join('')}
      </ul>
    </div>
    <div style="border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; background: #fafafa;">
      <strong style="color: #0f1c3f; display: block; margin-bottom: 4px;">Expected Learning Outcomes:</strong>
      <ul style="margin: 0; padding-left: 16px; color: #475569;">
        ${learningOutcomes.map(o => `<li>${o}</li>`).join('')}
      </ul>
    </div>
  </div>

  <div class="footer-seal">
    <div>
      <div><strong>Official Campus:</strong> ${settings.address || 'Charsadda, Khyber Pakhtunkhwa'}</div>
      <div><strong>Helpline:</strong> ${settings.phone || '+92 300 5491203'} | <strong>Email:</strong> ${settings.email || 'integratedstudysolutionsinfo@gmail.com'}</div>
      <div><strong>Academic Session:</strong> 2026-2027 · Verified Institutional Publication</div>
    </div>
    <div style="text-align: center;">
      <div style="border-top: 1px dashed #94a3b8; width: 140px; margin: 0 auto 4px auto;"></div>
      <div style="font-weight: bold; color: #0f172a;">Director Admissions</div>
      <div style="font-size: 9px; color: #64748b;">${settings.name || 'ISS Academic Secretariat'}</div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ISS_Academy_${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_Overview.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-12 pb-24 font-['Poppins',sans-serif] bg-slate-50/50">
      
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-14 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:20px_20px] opacity-15 pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
          
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-200 mb-6">
            <Link to="/" className="hover:text-amber-400 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
            <Link to="/courses" className="hover:text-amber-400 transition-colors">Programs</Link>
            <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-amber-300 truncate max-w-xs sm:max-w-md">{title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-800/90 text-amber-400 px-3 py-1 rounded-full border border-blue-700/60 inline-flex items-center gap-1.5 shadow-xs">
              <School className="w-3.5 h-3.5 text-amber-400" />
              {category}
            </span>

            <span className={`text-xs font-bold uppercase px-3 py-1 rounded-full border shadow-xs inline-flex items-center gap-1.5 ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
              <CreditCard className="w-3.5 h-3.5" />
              {freqMeta.badge}
            </span>

            {batches.length > 0 ? (
              <span className="text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                {batches.length} Active {batches.length === 1 ? 'Batch Open' : 'Batches Open'}
              </span>
            ) : (
              <span className="text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-full flex items-center gap-1.5">
                Admissions Ongoing
              </span>
            )}

            <button
              onClick={handleOpenPrintModal}
              className="text-xs font-bold text-slate-100 bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1 rounded-full inline-flex items-center gap-1.5 ml-auto transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span>Print / Download PDF</span>
            </button>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 max-w-4xl font-serif text-white leading-tight">
            {title}
          </h1>

          <p className="text-base sm:text-lg text-blue-100 max-w-3xl leading-relaxed mb-8">
            {description}
          </p>

          {/* Quick Highlight Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl pt-4 border-t border-blue-800/60 text-xs">
            <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
              <span className="text-blue-300 block text-[11px] font-semibold uppercase">Program Duration</span>
              <span className="font-bold text-white text-sm mt-0.5 block flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" /> {duration}
              </span>
            </div>

            <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
              <span className="text-blue-300 block text-[11px] font-semibold uppercase">Investment Cycle</span>
              <span className="font-bold text-amber-400 text-sm mt-0.5 block flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5" /> {feeDisplay} <span className="text-[11px] font-normal text-blue-200">{freqMeta.key !== 'total-course' ? freqMeta.suffix : ''}</span>
              </span>
            </div>

            <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
              <span className="text-blue-300 block text-[11px] font-semibold uppercase">Subjects &amp; Topics</span>
              <span className="font-bold text-white text-sm mt-0.5 block flex items-center gap-1.5">
                <ListChecks className="w-3.5 h-3.5 text-emerald-400" /> {subjects.length} Subjects ({totalTopicsCount} Topics)
              </span>
            </div>

            <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
              <span className="text-blue-300 block text-[11px] font-semibold uppercase">Prescribed Books</span>
              <span className="font-bold text-white text-sm mt-0.5 block flex items-center gap-1.5">
                <BookMarked className="w-3.5 h-3.5 text-sky-400" /> {books.length} Required Textbooks
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Full Fee Structure, Curriculum, Books, Outcomes & Batches */}
        <div className="lg:col-span-8 space-y-10">

          {/* Interactive In-Page Navigation Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
            <button
              onClick={() => setActiveTab('fee')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'fee' 
                  ? 'bg-emerald-700 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Complete Fee Structure</span>
            </button>

            <button
              onClick={() => setActiveTab('curriculum')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'curriculum' 
                  ? 'bg-blue-900 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>Subjects &amp; Topics ({subjects.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('books')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'books' 
                  ? 'bg-amber-600 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <BookMarked className="w-4 h-4" />
              <span>Prescribed Books ({books.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('eligibility')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'eligibility' 
                  ? 'bg-purple-800 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Eligibility &amp; Pedagogy</span>
            </button>

            {batches.length > 0 && (
              <button
                onClick={() => setActiveTab('batches')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                  activeTab === 'batches' 
                    ? 'bg-blue-700 text-white shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Batches ({batches.length})</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('faculty')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                activeTab === 'faculty' 
                  ? 'bg-slate-900 text-white shadow-sm' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Faculty Mentors</span>
            </button>
          </div>

          {/* SECTION 1: COMPLETE ITEM-BY-ITEM FEE STRUCTURE */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 uppercase tracking-wide">
                    Institutional Fee Schedule
                  </span>
                  <span className="text-xs text-slate-400">· Transparent &amp; Itemized</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2 font-serif">
                  <Receipt className="w-6 h-6 text-emerald-700" /> Complete Fee Structure Breakdown
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Complete breakdown of tuition fees, student registration dues, study books, mock exam kits, and payment schedules.
                </p>
              </div>

              {/* Total Fee Callout Box */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 text-right shrink-0">
                <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider block">
                  Total Program Investment
                </span>
                <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-950">{feeDisplay}</span>
                  {freqMeta.key !== 'total-course' && (
                    <span className="text-xs font-bold text-emerald-800">{freqMeta.suffix}</span>
                  )}
                </div>
                <span className="text-[10px] text-emerald-700 block font-medium mt-0.5">
                  ({freqMeta.periodText} · {freqMeta.billingDescription})
                </span>
              </div>
            </div>

            {/* Fee Items Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3.5 px-4 sm:px-6 font-bold">Fee Component &amp; Description</th>
                    <th className="py-3.5 px-4 font-bold text-center">Billing Cadence</th>
                    <th className="py-3.5 px-4 font-bold text-center">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 font-bold text-right">Amount (PKR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {feeItems.map((item, idx) => {
                    const itemPeriodicity = item.periodicity || (paymentFrequency === 'total-course' ? 'one-time' : paymentFrequency);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 sm:px-6">
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{item.title}</span>
                          </div>
                          {item.description && (
                            <p className="text-xs text-slate-500 mt-1 pl-6 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-4 text-center">
                          <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize border ${
                            itemPeriodicity === 'monthly' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                            itemPeriodicity === 'quarterly' ? 'bg-purple-50 text-purple-800 border-purple-200' :
                            itemPeriodicity === 'annually' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                            'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {itemPeriodicity === 'one-time' ? 'One-Time' : 
                             itemPeriodicity === 'per-test' ? 'Per Test' : 
                             itemPeriodicity}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-center">
                          {item.isOptional ? (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                              Optional Add-on
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50/70 px-2 py-0.5 rounded-md border border-emerald-200">
                              Included / Mandatory
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 sm:px-6 text-right font-extrabold text-slate-900 whitespace-nowrap">
                          PKR {Number(item.amount).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900 text-xs sm:text-sm">
                    <td colSpan={3} className="py-4 px-4 sm:px-6">
                      <div className="flex items-center gap-2">
                        <Calculator className="w-4 h-4 text-slate-500" />
                        <span>Stated Program Investment ({freqMeta.label} Basis)</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 sm:px-6 text-right text-base sm:text-lg font-black text-blue-950">
                      {feeDisplay}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Fee Notes, Scholarships & Concessions Box */}
            <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-amber-50/40 rounded-2xl border border-blue-200/80 p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <h4 className="text-sm font-bold text-blue-950 uppercase tracking-wide">
                    Fee Policies, Concessions &amp; Payment Options
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                    {feeNotes}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-blue-200/60 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Merit Scholarships:</strong> Up to 50% discount</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Sibling Concession:</strong> 10% reduction</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Installments:</strong> 2 to 3 flexible parts</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500">
                  Payments accepted via Bank Transfer (Meezan/HBL/Bank Al Habib), JazzCash, EasyPaisa, or Cash at Campus Office.
                </span>
                <Link
                  to="/scholarship"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 bg-white hover:bg-blue-50 border border-blue-300 px-3.5 py-1.5 rounded-xl transition-all shadow-2xs"
                >
                  <Award className="w-3.5 h-3.5 text-amber-500" /> Apply for Academy Scholarship
                </Link>
              </div>
            </div>

          </div>

          {/* SECTION 2: COMPLETE COURSE DETAILS — SUBJECTS, TOPICS & MODULES */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 uppercase tracking-wide">
                  Curriculum Architecture
                </span>
                <span className="text-xs text-slate-400">· {subjects.length} Complete Subjects</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2 font-serif">
                <ListChecks className="w-6 h-6 text-blue-900" /> Complete Course Details: Subjects &amp; Topics
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Detailed micro-curriculum mapped against provincial textbook boards and competitive entrance exam patterns.
              </p>
            </div>

            {/* Subjects Cards */}
            <div className="space-y-6">
              {subjects.map((subj, sIdx) => (
                <div 
                  key={sIdx}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 sm:p-6 space-y-4 hover:border-blue-300 transition-all shadow-2xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                        {sIdx + 1}
                      </span>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          {subj.name}
                        </h3>
                        {subj.code && (
                          <span className="text-[11px] font-mono text-slate-500 font-semibold">
                            Module Code: {subj.code}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {subj.totalHours && (
                        <span className="text-xs font-semibold bg-white border border-slate-200 text-slate-700 px-3 py-1 rounded-xl shadow-2xs flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          <span>{subj.totalHours}</span>
                        </span>
                      )}
                      <span className="text-xs font-bold bg-blue-100 text-blue-900 px-3 py-1 rounded-xl">
                        {subj.topics?.length || 0} Topics
                      </span>
                      {Number(subj.feeAmount || 0) > 0 && (
                        <span className="text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-xl">
                          PKR {Number(subj.feeAmount).toLocaleString()} / {subj.feePeriodicity || 'monthly'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Topics List Grid */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Syllabus Topics Covered:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {subj.topics && subj.topics.map((topic, tIdx) => (
                        <div 
                          key={tIdx} 
                          className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-800 shadow-2xs hover:border-blue-200 transition-colors"
                        >
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {tIdx + 1}
                          </span>
                          <span className="leading-relaxed font-medium">{topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Subject Learning Outcomes if any */}
                  {subj.learningOutcomes && subj.learningOutcomes.length > 0 && (
                    <div className="pt-2 text-xs text-slate-600 bg-white/60 p-3 rounded-xl border border-slate-200/60">
                      <strong className="text-slate-800 font-semibold block mb-1">Key Subject Mastery:</strong>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                        {subj.learningOutcomes.map((lo, lIdx) => (
                          <li key={lIdx}>{lo}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                </div>
              ))}
            </div>
          </div>

          {/* SECTION 3: PRESCRIBED BOOKS & STUDY KIT */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 uppercase tracking-wide">
                  Academic Literature
                </span>
                <span className="text-xs text-slate-400">· {books.length} Books Required</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2 font-serif">
                <BookMarked className="w-6 h-6 text-amber-600" /> Prescribed Books &amp; Study Materials to be Used
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Official textbooks, solved past paper volumes, and ISS academy revision compendiums utilized throughout this course.
              </p>
            </div>

            {/* Books Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {books.map((book, bIdx) => (
                <div 
                  key={bIdx}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-amber-300 transition-all shadow-2xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                        {book.type || 'Prescribed Textbook'}
                      </span>
                      {book.isProvidedByAcademy ? (
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                          <Check className="w-3 h-3 text-emerald-600" /> Provided in Kit
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          Reference Manual
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 leading-snug">
                      {book.title}
                    </h4>

                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Publisher/Author: <strong className="text-slate-700">{book.authorOrPublisher}</strong></span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                    <span>{book.isProvidedByAcademy ? 'Handed over on 1st day of orientation' : 'Available in academy reference library'}</span>
                    {book.fileAsset && book.fileAsset.deliveryType === 'public' && (
                      <a
                        href={`https://res.cloudinary.com/${book.fileAsset.cloudName}/raw/upload/v${book.fileAsset.version}/${book.fileAsset.publicId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-900 text-white font-bold hover:bg-blue-800"
                      >
                        <Download className="w-3.5 h-3.5" /> Download
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Academy Study Kit Guarantee:</strong> All registered students receive the official ISS Compendium, chapter-wise MCQs workbook, formula sheets, and past 10 years solved papers on their first day of classes.
              </p>
            </div>
          </div>

          {/* SECTION 4: ELIGIBILITY, LEARNING OUTCOMES & PEDAGOGY */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-purple-900 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200 uppercase tracking-wide">
                  Academic Standards
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2 font-serif">
                <Award className="w-6 h-6 text-purple-700" /> Eligibility, Target Outcomes &amp; Pedagogy
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Eligibility */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-bold">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Admission Eligibility</h3>
                <ul className="space-y-2 text-xs text-slate-600">
                  {eligibilityCriteria.map((crit, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-700 shrink-0 mt-0.5" />
                      <span>{crit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Outcomes */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Learning Outcomes</h3>
                <ul className="space-y-2 text-xs text-slate-600">
                  {learningOutcomes.map((out, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{out}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Methodology */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Teaching Methodology</h3>
                <ul className="space-y-2 text-xs text-slate-600">
                  {pedagogyMethodology.map((ped, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                      <span>{ped}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            {/* Certification & Schedule Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                <Calendar className="w-5 h-5 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase">Standard Class Timings</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium">{classScheduleDetails}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-start gap-3">
                <Award className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase">Credential Awarded</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium">{certificateAwarded}</p>
                </div>
              </div>
            </div>

          </div>

          {/* SECTION 5: UPCOMING BATCH SCHEDULES */}
          {batches.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 font-serif">Upcoming Batch Schedules</h2>
                  <p className="text-xs text-slate-500 mt-1">Select an optimal morning or evening slot for your coaching.</p>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Admissions Open
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {batches.map(batch => (
                  <div key={batch.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 hover:border-blue-400 hover:bg-white transition-all shadow-2xs">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900">{batch.name}</h4>
                      <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
                        Cap: {batch.capacity} Seats
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{batch.schedule}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-xs">
                      <span className="text-slate-500">
                        {batch.enrolledStudentIds?.length || 0} Enrolled
                      </span>
                      <Link
                        to={`/admissions?program=${encodeURIComponent(title)}&batch=${encodeURIComponent(batch.name)}`}
                        className="text-xs font-bold text-blue-900 hover:text-amber-600 transition-colors"
                      >
                        Enroll in Batch →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 6: ASSIGNED FACULTY & MENTORS */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 border-b border-slate-100 pb-4 font-serif">
              Assigned Faculty &amp; Subject Mentors
            </h2>

            {facultyMembers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {facultyMembers.map(fac => (
                  <div key={fac.id} className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:border-slate-200 transition-all">
                    <img
                      src={fac.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300"}
                      alt={fac.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <h4 className="text-base font-bold text-slate-900">{fac.name}</h4>
                      <p className="text-xs font-semibold text-blue-900">{fac.subject}</p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{fac.qualification}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Instruction is delivered by our distinguished faculty team comprising veteran examiners and subject specialists.
              </p>
            )}
          </div>

        </div>

        {/* Right Column: Quick Info, Fee Badge, Apply & Print Actions */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 sticky top-28 space-y-6">
            
            {/* Pricing Summary */}
            <div className="text-center pb-6 border-b border-slate-100">
              <div className="flex items-center justify-center gap-1.5 mb-1.5">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  Program Investment
                </span>
                <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
                  {freqMeta.badge}
                </span>
              </div>
              <div className="flex items-baseline justify-center gap-1.5">
                <div className="text-3xl font-extrabold text-blue-900">{feeDisplay}</div>
                {freqMeta.key !== 'total-course' && (
                  <span className="text-sm font-bold text-slate-600">{freqMeta.suffix}</span>
                )}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {freqMeta.billingDescription} · Complete test series &amp; study materials access
              </span>
            </div>

            {/* Program Specs List */}
            <div className="space-y-4 text-sm text-slate-700">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <CreditCard className="w-4 h-4 text-emerald-600" /> Billing Schedule
                </span>
                <span className="font-semibold text-slate-900 text-right">{freqMeta.periodText}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <Clock className="w-4 h-4 text-amber-500" /> Duration
                </span>
                <span className="font-semibold text-slate-900">{duration}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <BookOpen className="w-4 h-4 text-blue-600" /> Mode
                </span>
                <span className="font-semibold text-slate-900">On-Campus / Hybrid</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <Calendar className="w-4 h-4 text-emerald-600" /> Admissions
                </span>
                <span className="font-semibold text-emerald-700 text-right">Currently Open</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <BookMarked className="w-4 h-4 text-purple-600" /> Study Books
                </span>
                <span className="font-semibold text-slate-900 text-right">{books.length} Books Included</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="space-y-3 pt-2">
              <Link 
                to={`/admissions?program=${encodeURIComponent(title)}`}
                className="block w-full py-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-center shadow-md transition-all text-base cursor-pointer"
              >
                Apply For Admission
              </Link>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={generatingPdf}
                className="w-full py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-center shadow-sm transition-all text-sm cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {generatingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <Download className="w-4 h-4 text-amber-400" />
                )}
                <span>{generatingPdf ? 'Generating PDF...' : 'Download Official PDF Prospectus'}</span>
              </button>

              <Link 
                to="/scholarship"
                className="block w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold rounded-xl text-center border border-emerald-200 transition-all text-xs cursor-pointer flex items-center justify-center gap-2"
              >
                <Award className="w-3.5 h-3.5 text-emerald-700" />
                <span>Apply for Scholarship (Up to 50%)</span>
              </Link>

              <div className="grid grid-cols-2 gap-2">
                <Link 
                  to="/prospectus"
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-center transition-all text-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Full Prospectus
                </Link>
                <button 
                  onClick={handleOpenPrintModal}
                  className="py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-xl text-center border border-blue-200 transition-all text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                  title="Open Print &amp; PDF Overview"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-700" /> Print Overview
                </button>
              </div>

              <Link 
                to="/contact"
                className="block w-full py-2 text-slate-600 hover:text-blue-900 text-center text-xs font-semibold hover:underline"
              >
                Have questions? Speak to Admissions Counselor →
              </Link>
            </div>

            {/* Guarantee Badge */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-xs text-blue-900 flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-blue-700 shrink-0" />
              <span>Official ISS curriculum with complete test series, question bank, and textbook kit provided.</span>
            </div>

          </div>
        </div>

      </section>

      {/* PRINT OVERVIEW MODAL & HIGH-RESOLUTION DOCUMENT VIEW */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-xs font-['Poppins',sans-serif] animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
            
            {/* Modal Control Header (Hidden from printer) */}
            <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 no-print">
              <div>
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
                  <Printer className="w-5 h-5 text-amber-400" />
                  Official Program Prospectus &amp; Fee Blueprint
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Print directly to your printer or download high-resolution official PDF.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={generatingPdf}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-60"
                  title="Download Vector PDF"
                >
                  {generatingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Download PDF Document</span>
                </button>

                <button
                  type="button"
                  onClick={handleTriggerBrowserPrint}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  title="Print using Browser Print Dialog"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Document (Ctrl+P)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Close Window"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Print notice if iframe restricts direct window.print */}
            {printNotice && (
              <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900 flex items-center justify-between no-print">
                <span>{printNotice}</span>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="underline font-bold hover:text-amber-950 ml-2"
                >
                  Click here to download PDF
                </button>
              </div>
            )}

            {/* Printable Document Body Container */}
            <div className="p-6 sm:p-10 overflow-y-auto bg-slate-100/60 flex-1">
              
              {/* Paper Sheet Preview (.course-print-document is isolated for @media print) */}
              <div className="course-print-document bg-white border border-slate-300 rounded-2xl shadow-lg p-6 sm:p-10 max-w-3xl mx-auto space-y-6 text-slate-900">
                
                {/* Official Institutional Letterhead with Real Logo, Name, Tagline & Address */}
                <div className="bg-[#0f1c3f] text-white p-5 sm:p-6 rounded-2xl border-b-4 border-amber-500 shadow-xs flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1">
                    <img 
                      src={settings.logoUrl || "/isslogo.jpg"} 
                      alt="ISS Academy Logo" 
                      className="w-16 h-16 sm:w-20 sm:h-20 object-contain shrink-0 drop-shadow-sm rounded-md"
                    />
                    <div className="space-y-1 min-w-0">
                      <h1 className="text-lg sm:text-xl font-black text-white tracking-tight font-serif leading-tight">
                        {settings.name || 'INTEGRATED STUDY SOLUTIONS (ISS)'}
                      </h1>
                      <p className="text-xs text-amber-400 italic font-medium leading-tight">
                        {settings.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium'}
                      </p>
                      <p className="text-[11px] text-slate-200 flex items-start gap-1 mt-1.5 leading-snug">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{settings.address || 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda'}</span>
                      </p>
                      <p className="text-[11px] text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 text-emerald-400" /> {settings.phone || '+92 300 5491203'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-blue-300" /> {settings.email || 'integratedstudysolutionsinfo@gmail.com'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left md:text-right shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-blue-800/80">
                    <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 uppercase whitespace-nowrap">
                      Official Curriculum Blueprint
                    </span>
                    <div className="text-xs text-slate-300 font-mono mt-1">Ref: ISS-{Date.now().toString(36).toUpperCase()}</div>
                    <div className="text-[11px] text-slate-300">Issue Date: {new Date().toLocaleDateString('en-GB')}</div>
                  </div>
                </div>

                {/* Program Summary Banner */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 font-serif">
                      {title}
                    </h2>
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
                      {freqMeta.badge} ({freqMeta.label})
                    </span>
                  </div>
                  
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {description}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                      <strong className="text-slate-800">{category}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Duration</span>
                      <strong className="text-slate-800">{duration}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Billing Cycle</span>
                      <strong className="text-slate-800">{freqMeta.periodText}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Stated Investment</span>
                      <strong className="text-blue-900 font-black">{feeDisplay} {freqMeta.key !== 'total-course' ? freqMeta.suffix : ''}</strong>
                    </div>
                  </div>
                </div>

                {/* Section 1: Itemized Fee Schedule */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-xs sm:text-sm font-bold text-blue-950 uppercase tracking-wide flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-emerald-700" /> 1. Itemized Fee Structure
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">All Dues in PKR</span>
                  </div>

                  <table className="w-full text-left border-collapse text-xs border border-slate-200 rounded-lg overflow-hidden">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                        <th className="py-2.5 px-3">Fee Component</th>
                        <th className="py-2.5 px-3 text-center">Frequency</th>
                        <th className="py-2.5 px-3 text-center">Inclusion</th>
                        <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {feeItems.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {item.title}
                            {item.description && (
                              <div className="text-[10px] text-slate-500 font-normal mt-0.5">{item.description}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center capitalize text-slate-600">
                            {item.periodicity || (paymentFrequency === 'total-course' ? 'one-time' : paymentFrequency)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="text-[10px] font-bold text-emerald-800">
                              {item.isOptional ? 'Optional' : 'Mandatory'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            PKR {Number(item.amount).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                        <td colSpan={3} className="py-2.5 px-3">
                          Total Program Investment ({freqMeta.label} Basis)
                        </td>
                        <td className="py-2.5 px-3 text-right text-blue-900 text-sm font-black">
                          {feeDisplay}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  <div className="bg-amber-50/60 border border-amber-200 p-3 rounded-lg text-[11px] text-amber-950 space-y-1">
                    <strong>Financial Terms &amp; Scholarships:</strong>
                    <p className="text-slate-700 leading-relaxed">{feeNotes}</p>
                  </div>
                </div>

                {/* Section 2: Complete Curriculum & Subjects */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-xs sm:text-sm font-bold text-blue-950 uppercase tracking-wide flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-blue-800" /> 2. Subjects &amp; Detailed Curriculum
                    </h3>
                    <span className="text-[11px] text-slate-500 font-medium">{subjects.length} Subjects ({totalTopicsCount} Topics)</span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {subjects.map((subj, sIdx) => (
                      <div key={sIdx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span className="flex items-center gap-1.5">
                            <span className="w-4 h-4 rounded-full bg-blue-900 text-white text-[10px] flex items-center justify-center">
                              {sIdx + 1}
                            </span>
                            <span>{subj.name}</span>
                            {subj.code && <span className="text-[10px] font-mono text-slate-500">[{subj.code}]</span>}
                          </span>
                          <span className="text-[10px] font-semibold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
                            {subj.totalHours || '30 Hours'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 pl-6 leading-relaxed">
                          <strong>Topics Covered:</strong> {(subj.topics || []).join(' • ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 3: Prescribed Books */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-xs sm:text-sm font-bold text-blue-950 uppercase tracking-wide flex items-center gap-1.5">
                      <BookMarked className="w-4 h-4 text-amber-700" /> 3. Prescribed Textbooks &amp; Materials
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {books.map((b, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-white space-y-1">
                        <div className="font-bold text-slate-900 line-clamp-1">{b.title}</div>
                        <div className="text-[10px] text-slate-500 flex items-center justify-between">
                          <span>{b.authorOrPublisher}</span>
                          {b.isProvidedByAcademy && (
                            <span className="text-emerald-700 font-bold">[Included in Kit]</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 4: Eligibility & Timings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                  <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1">
                    <strong className="text-slate-900 uppercase text-[10px] block font-bold">Admission Eligibility:</strong>
                    <ul className="list-disc list-inside space-y-0.5 text-slate-600 text-[11px]">
                      {eligibilityCriteria.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1">
                    <strong className="text-slate-900 uppercase text-[10px] block font-bold">Class Timings &amp; Certification:</strong>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      <strong>Timings:</strong> {classScheduleDetails}<br />
                      <strong>Award:</strong> {certificateAwarded}
                    </p>
                  </div>
                </div>

                {/* Institutional Seal & Signatures Footer */}
                <div className="border-t-2 border-slate-300 pt-6 flex items-end justify-between text-xs text-slate-500">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-800">{settings.name || 'ISS Academic Secretariat'}</p>
                    <p className="text-[10px]">Official Campus: {settings.address || 'Charsadda, Khyber Pakhtunkhwa'} · Helpline: {settings.phone || '+92 300 5491203'}</p>
                    <p className="text-[10px] text-slate-400">Computer-generated institutional prospectus. Valid for 2026-2027 admissions.</p>
                  </div>

                  <div className="text-center shrink-0">
                    <div className="w-32 border-b border-dashed border-slate-400 mb-1"></div>
                    <span className="text-[11px] font-bold text-slate-800 block">Director Admissions</span>
                    <span className="text-[9px] text-slate-400">{settings.name || 'Integrated Study Solutions'}</span>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
