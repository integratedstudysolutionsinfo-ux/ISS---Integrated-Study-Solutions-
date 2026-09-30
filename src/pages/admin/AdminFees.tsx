import { useEffect, useState } from 'react';
import { 
  fetchFeeStructures, 
  saveFeeStructure, 
  fetchInvoices, 
  bulkGenerateInvoices, 
  recordPayment, 
  applyConcession, 
  fetchExamEligibility, 
  updateExamEligibility, 
  fetchFinancialReports,
  FeeStructure, 
  Invoice, 
  PaymentRecord, 
  ExamEligibility, 
  FinancialReportsSummary 
} from '../../services/feeService';
import { adminFetchStudents } from '../../services/adminService';
import { StudentProfile } from '../../services/studentService';
import { generateInvoicePDF, generateReceiptPDF } from '../../utils/pdfGenerator';
import DataTable from '../../components/DataTable';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import CreateIndividualInvoiceModal from '../../components/admin/CreateIndividualInvoiceModal';
import { 
  CreditCard, 
  TrendingUp, 
  AlertTriangle, 
  Users, 
  Plus, 
  FileText, 
  DollarSign, 
  Download, 
  Percent, 
  ShieldAlert, 
  ShieldCheck, 
  Calendar, 
  CheckCircle2, 
  Loader2, 
  FileSpreadsheet, 
  Clock,
  Receipt
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminFees() {
  const { userData } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'invoices' | 'eligibility' | 'reports'>('overview');
  
  // Real-time calculated metrics state
  const [metrics, setMetrics] = useState({
    collectedThisMonth: 0,
    totalOutstanding: 0,
    totalInvoiced: 0
  });
  
  // Data states
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [eligibilityList, setEligibilityList] = useState<ExamEligibility[]>([]);
  const [reports, setReports] = useState<FinancialReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState('');

  // Invoice Filter
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isIndividualModalOpen, setIsIndividualModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isConcessionModalOpen, setIsConcessionModalOpen] = useState(false);
  const [isStructureModalOpen, setIsStructureModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);

  // Selected entities for modals
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedStudentForOverride, setSelectedStudentForOverride] = useState<ExamEligibility | null>(null);

  // Forms
  const [bulkStructureId, setBulkStructureId] = useState('');
  const [bulkDueDate, setBulkDueDate] = useState('2026-10-15');
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Payment Form
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank Transfer' | 'JazzCash/EasyPaisa'>('Cash');
  const [payRef, setPayRef] = useState('');
  const [payRemarks, setPayRemarks] = useState('');
  const [paySubmitting, setPaySubmitting] = useState(false);

  // Concession Form
  const [concType, setConcType] = useState<'Merit' | 'Sibling' | 'Need-Based' | 'Special Waiver'>('Merit');
  const [concAmount, setConcAmount] = useState<number>(5000);
  const [concReason, setConcReason] = useState('');
  const [concSubmitting, setConcSubmitting] = useState(false);

  // Override Form
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideExpiry, setOverrideExpiry] = useState('2026-10-31');

  // Fee Structure Form
  const [fsName, setFsName] = useState('');
  const [fsCourseId, setFsCourseId] = useState('c1');
  const [fsItems, setFsItems] = useState<{ name: string; amount: number; type: 'one-time' | 'monthly' | 'per-term' }[]>([
    { name: 'Tuition Fee', amount: 35000, type: 'monthly' }
  ]);

  async function loadAllData() {
    try {
      const [fs, invs, stus, elig, reps] = await Promise.all([
        fetchFeeStructures(),
        fetchInvoices(),
        adminFetchStudents(),
        fetchExamEligibility(),
        fetchFinancialReports()
      ]);
      setFeeStructures(fs);
      setInvoices(invs);
      setStudents(stus);
      setEligibilityList(elig);
      setReports(reps);
      if (fs.length > 0 && !bulkStructureId) {
        setBulkStructureId(fs[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();

    // Real-time listener for Firestore Collections (Payments, Invoices, Students)
    const currentYearMonth = new Date().toISOString().slice(0, 7); // '2026-09'

    const unsubPayments = onSnapshot(collection(db, 'payments'), (snap) => {
      let sumMonth = 0;
      snap.docs.forEach(docSnap => {
        const p = docSnap.data();
        if (p.paidAt && String(p.paidAt).startsWith(currentYearMonth)) {
          sumMonth += Number(p.amount) || 0;
        }
      });
      setMetrics(prev => ({ ...prev, collectedThisMonth: sumMonth }));
    });

    const unsubInvoices = onSnapshot(collection(db, 'invoices'), (snap) => {
      let sumOutstanding = 0;
      let sumInvoiced = 0;
      const list: Invoice[] = [];

      snap.docs.forEach(docSnap => {
        const inv = { id: docSnap.id, ...docSnap.data() } as Invoice;
        list.push(inv);

        sumInvoiced += Number(inv.totalAmount) || 0;
        if (['UNPAID', 'PARTIALLY_PAID', 'OVERDUE'].includes(inv.status)) {
          sumOutstanding += Number(inv.balance) || 0;
        }
      });

      setInvoices(list);
      setMetrics(prev => ({
        ...prev,
        totalOutstanding: sumOutstanding,
        totalInvoiced: sumInvoiced
      }));
    });

    const unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
      const stuList: StudentProfile[] = [];
      snap.docs.forEach(docSnap => {
        const data = docSnap.data();
        stuList.push({ id: docSnap.id, studentId: data.studentId || docSnap.id, ...data } as StudentProfile);
      });
      setStudents(stuList);
    });

    return () => {
      unsubPayments();
      unsubInvoices();
      unsubStudents();
    };
  }, []);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3500);
  };

  // Bulk Invoice Handler
  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const structure = feeStructures.find(f => f.id === bulkStructureId);
    if (!structure) return;

    setBulkSubmitting(true);
    try {
      const count = await bulkGenerateInvoices(structure, students, bulkDueDate);
      setIsBulkModalOpen(false);
      showNotification(`Successfully created ${count} invoices for ${structure.name}!`);
      await loadAllData();
    } catch (err) {
      console.error(err);
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Record Payment Handler
  const handleOpenPaymentModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPayAmount(invoice.balance);
    setPayMethod('Cash');
    setPayRef('');
    setPayRemarks(`Tuition settlement for invoice ${invoice.invoiceNumber}`);
    setIsPaymentModalOpen(true);
  };

  const handleRecordPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    setPaySubmitting(true);
    try {
      const receiptNumber = `REC-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const balanceAfter = Math.max(0, selectedInvoice.balance - Number(payAmount));

      const paymentRecord: PaymentRecord = {
        id: `pay-${Date.now()}`,
        receiptNumber,
        studentId: selectedInvoice.studentId,
        studentName: selectedInvoice.studentName,
        rollNo: selectedInvoice.studentRollNo,
        invoiceId: selectedInvoice.id,
        invoiceNumber: selectedInvoice.invoiceNumber,
        amount: Number(payAmount),
        method: payMethod,
        transactionRef: payRef || 'N/A',
        paidAt: new Date().toISOString().split('T')[0],
        receivedByUserId: userData?.uid || 'admin-desk',
        receivedByName: userData?.displayName || 'ISS Accounts Officer',
        balanceAfter,
        remarks: payRemarks
      };

      await recordPayment(paymentRecord, selectedInvoice);
      setIsPaymentModalOpen(false);
      showNotification(`Payment recorded! Generated Receipt #${receiptNumber}`);

      // Auto trigger receipt download option
      generateReceiptPDF({
        receiptNumber,
        paidAt: paymentRecord.paidAt,
        studentName: selectedInvoice.studentName,
        rollNo: selectedInvoice.studentRollNo,
        invoiceNumber: selectedInvoice.invoiceNumber,
        amount: Number(payAmount),
        method: payMethod,
        transactionRef: payRef,
        receivedByName: paymentRecord.receivedByName,
        balanceAfter,
        remarks: payRemarks
      });

      await loadAllData();
    } catch (err) {
      console.error(err);
    } finally {
      setPaySubmitting(false);
    }
  };

  // Concession Handler
  const handleOpenConcessionModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setConcType('Merit');
    setConcAmount(5000);
    setConcReason('High entrance test score merit discount');
    setIsConcessionModalOpen(true);
  };

  const handleConcessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    setConcSubmitting(true);
    try {
      await applyConcession({
        id: `cnc-${Date.now()}`,
        studentId: selectedInvoice.studentId,
        studentName: selectedInvoice.studentName,
        type: concType,
        discountType: 'fixed',
        value: Number(concAmount),
        amount: Number(concAmount),
        reason: concReason,
        approvedByUserId: userData?.uid || 'admin',
        validUntil: '2026-12-31',
        isActive: true
      }, selectedInvoice);

      setIsConcessionModalOpen(false);
      showNotification(`Applied PKR ${Number(concAmount).toLocaleString()} concession to invoice.`);
      await loadAllData();
    } catch (err) {
      console.error(err);
    } finally {
      setConcSubmitting(false);
    }
  };

  // Exam Eligibility Toggle & Override Handlers
  const handleToggleEligibility = async (item: ExamEligibility) => {
    const nextStatus = !item.isEligible;
    const reason = nextStatus ? 'Administrative clearance granted' : 'Pending fee balance exceeds limit';
    await updateExamEligibility(item.studentId, nextStatus, reason);
    showNotification(`Student exam status updated to: ${nextStatus ? 'Eligible' : 'Blocked'}`);
    await loadAllData();
  };

  const handleOpenOverrideModal = (item: ExamEligibility) => {
    setSelectedStudentForOverride(item);
    setOverrideReason('Allowed conditional sitting for Midterms upon parent undertaking');
    setOverrideExpiry('2026-10-31');
    setIsOverrideModalOpen(true);
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForOverride) return;

    await updateExamEligibility(
      selectedStudentForOverride.studentId,
      true,
      'Administrative Fee Override',
      overrideReason,
      overrideExpiry,
      userData?.uid || 'admin'
    );

    setIsOverrideModalOpen(false);
    showNotification(`Override granted for ${selectedStudentForOverride.studentName} until ${overrideExpiry}!`);
    await loadAllData();
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = ['Invoice No', 'Student Name', 'Roll No', 'Course', 'Issue Date', 'Due Date', 'Total (PKR)', 'Paid (PKR)', 'Balance (PKR)', 'Status'];
    const rows = invoices.map(i => [
      i.invoiceNumber,
      `"${i.studentName}"`,
      i.studentRollNo,
      `"${i.courseTitle}"`,
      i.issueDate,
      i.dueDate,
      i.totalAmount,
      i.amountPaid,
      i.balance,
      i.status
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ISS_Financial_Invoices_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredInvoices = invoices.filter(inv => {
    if (statusFilter === 'ALL') return true;
    return inv.status === statusFilter;
  });

  const invoiceColumns = [
    { 
      header: 'Invoice #', 
      accessor: (row: Invoice) => (
        <div>
          <span className="font-bold text-slate-900">{row.invoiceNumber}</span>
          <div className="text-[11px] text-slate-500">Issued: {row.issueDate}</div>
        </div>
      ) 
    },
    { 
      header: 'Student', 
      accessor: (row: Invoice) => (
        <div>
          <div className="font-bold text-blue-950">{row.studentName}</div>
          <div className="text-xs text-slate-500">Roll: {row.studentRollNo} · {row.courseTitle}</div>
        </div>
      ) 
    },
    { header: 'Due Date', accessor: 'dueDate' as keyof Invoice, className: 'text-xs text-slate-600 font-medium' },
    { 
      header: 'Amount / Balance', 
      accessor: (row: Invoice) => (
        <div>
          <div className="font-bold text-slate-900">PKR {row.totalAmount.toLocaleString()}</div>
          <div className={`text-xs font-semibold ${row.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            Bal: PKR {row.balance.toLocaleString()}
          </div>
        </div>
      ) 
    },
    { 
      header: 'Status', 
      accessor: (row: Invoice) => {
        if (row.status === 'PAID') {
          return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-bold">PAID</span>;
        } else if (row.status === 'PARTIALLY_PAID') {
          return <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-bold">PARTIAL</span>;
        } else if (row.status === 'OVERDUE') {
          return <span className="bg-red-50 text-red-700 border border-red-200 px-2.5 py-1 rounded-full text-xs font-bold">OVERDUE</span>;
        }
        return <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-bold">UNPAID</span>;
      } 
    },
    {
      header: 'Actions',
      accessor: (row: Invoice) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.balance > 0 && (
            <button
              onClick={() => handleOpenPaymentModal(row)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer shadow-xs"
              title="Record Payment"
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Pay</span>
            </button>
          )}

          {row.balance > 0 && !row.concessionAmount && (
            <button
              onClick={() => handleOpenConcessionModal(row)}
              className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 rounded-lg transition-colors cursor-pointer"
              title="Apply Concession"
            >
              <Percent className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => generateInvoicePDF({
              invoiceNumber: row.invoiceNumber,
              issueDate: row.issueDate,
              dueDate: row.dueDate,
              studentName: row.studentName,
              rollNo: row.studentRollNo,
              courseTitle: row.courseTitle,
              items: row.items || [],
              subtotal: row.subtotal,
              concessionAmount: row.concessionAmount,
              concessionReason: row.concessionReason,
              totalAmount: row.totalAmount,
              amountPaid: row.amountPaid,
              balance: row.balance,
              status: row.status
            })}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
            title="Download PDF Invoice"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-7 h-7 text-blue-900" />
            <span>Comprehensive Fee Ledger & Financial System</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage fee structures, bulk generate monthly invoices, record payment receipts, and enforce exam eligibility locks.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setIsIndividualModalOpen(true)}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-slate-950" />
            <span>Create Individual Invoice</span>
          </button>
          <button
            onClick={() => setIsBulkModalOpen(true)}
            className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Bulk Generate Invoices</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-3 py-2.5 rounded-xl transition-all text-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{notification}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'overview'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Ledger Overview
        </button>
        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'invoices'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Invoices & Payments ({invoices.length})
        </button>
        <button
          onClick={() => setActiveTab('eligibility')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'eligibility'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Exam Eligibility Blocking</span>
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'reports'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Financial Reports & Aging
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Collected This Month</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-3xl font-extrabold text-slate-900">
                PKR {metrics.collectedThisMonth.toLocaleString()}
              </h3>
              <p className="text-xs text-emerald-600 font-semibold mt-1">Direct Bank & Cash Collections</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Outstanding</span>
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-3xl font-extrabold text-slate-900">
                PKR {metrics.totalOutstanding.toLocaleString()}
              </h3>
              <p className="text-xs text-red-600 font-semibold mt-1">Pending fee reconciliation</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fee Defaulters</span>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-3xl font-extrabold text-slate-900">
                {(() => {
                  const set = new Set<string>();
                  students.forEach(s => { 
                    const id = s.studentId || s.id;
                    if (s.examEligible === false && id) set.add(id); 
                  });
                  invoices.forEach(i => { if (i.status === 'OVERDUE' && i.studentId) set.add(i.studentId); });
                  return set.size;
                })()} Students
              </h3>
              <p className="text-xs text-amber-700 font-semibold mt-1">Overdue & exam locked</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Invoiced</span>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
              </div>
              <h3 className="text-3xl font-extrabold text-slate-900">
                PKR {metrics.totalInvoiced.toLocaleString()}
              </h3>
              <p className="text-xs text-blue-800 font-semibold mt-1">Across active batches</p>
            </div>
          </div>

          {/* Active Fee Structures Section */}
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Configured Fee Structures</h3>
                <p className="text-xs text-slate-500">Official fee blueprints used to bulk generate student monthly vouchers.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {feeStructures.map(fs => (
                <div key={fs.id} className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full uppercase">
                        {fs.courseTitle || 'Academy Batch'}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 mt-2">{fs.name}</h4>
                    </div>
                    <span className="text-lg font-extrabold text-emerald-700">
                      PKR {fs.totalAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200/60 text-xs">
                    {fs.items.map((item, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between text-slate-600">
                        <span>{item.name} ({item.type})</span>
                        <span className="font-semibold text-slate-900">PKR {item.amount.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => {
                        setBulkStructureId(fs.id);
                        setIsBulkModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                    >
                      Issue To Batch Students →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INVOICES & PAYMENTS */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          {/* Status Filter Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {['ALL', 'UNPAID', 'PARTIALLY_PAID', 'PAID', 'OVERDUE'].map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === status 
                      ? 'bg-blue-900 text-white shadow-xs' 
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {status === 'ALL' ? 'All Invoices' : status.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-500 font-semibold">
              Showing {filteredInvoices.length} of {invoices.length} invoices
            </div>
          </div>

          <DataTable
            data={filteredInvoices}
            columns={invoiceColumns}
            searchKey="studentName"
            searchPlaceholder="Search by student name or roll number..."
            pageSize={6}
          />
        </div>
      )}

      {/* TAB 3: EXAM ELIGIBILITY BLOCKING */}
      {activeTab === 'eligibility' && (
        <div className="space-y-6">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-950">Automated Financial Exam Lock Policy</h3>
              <p className="text-xs text-red-800 leading-relaxed mt-1">
                Students with unpaid or overdue balances are automatically flagged for test blocking. When <strong>Blocked</strong>, the student cannot access "Start Test" or scorecard views, and teachers see a "Fee Blocked" warning on the batch marks upload roster. Administrators can grant conditional overrides with an expiry date.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Student Examination Eligibility Roster</h3>
                <p className="text-xs text-slate-500">Live eligibility status synchronized with student test taking and result viewing.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Roll No</th>
                    <th className="py-3.5 px-6">Student Name</th>
                    <th className="py-3.5 px-6">Outstanding Fee</th>
                    <th className="py-3.5 px-6">Current Exam Status</th>
                    <th className="py-3.5 px-6">Reason / Override</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {eligibilityList.map((item) => (
                    <tr key={item.studentId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6 font-bold text-slate-900">{item.rollNo}</td>
                      <td className="py-4 px-6 font-semibold text-blue-950">{item.studentName}</td>
                      <td className="py-4 px-6">
                        <span className={`font-bold ${item.outstandingAmount > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                          PKR {item.outstandingAmount?.toLocaleString() || 0}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {item.isEligible ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Eligible for Exams</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full text-xs font-bold">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Exam Sitting Blocked</span>
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-xs text-slate-700">
                          {item.overrideReason ? (
                            <div>
                              <span className="font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                                Override: {item.overrideReason}
                              </span>
                              <div className="text-[10px] text-slate-400 mt-0.5">Expires: {item.overrideExpiry}</div>
                            </div>
                          ) : (
                            item.blockReason
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleEligibility(item)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                              item.isEligible 
                                ? 'bg-red-50 hover:bg-red-100 text-red-700' 
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {item.isEligible ? 'Block Exam' : 'Clear / Unblock'}
                          </button>
                          <button
                            onClick={() => handleOpenOverrideModal(item)}
                            className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                          >
                            Set Override
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REPORTS & AGING */}
      {activeTab === 'reports' && reports && (
        <div className="space-y-8">
          {/* Aging Buckets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">0 - 30 Days Overdue</span>
              <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                PKR {reports.agingReport.bucket0to30.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 mt-1">First notification grace period</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">31 - 60 Days Overdue</span>
              <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                PKR {reports.agingReport.bucket31to60.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Test portal automatically locked</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
              <span className="text-xs font-bold text-red-700 uppercase tracking-wider">60+ Days Overdue (Critical)</span>
              <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                PKR {reports.agingReport.bucket60plus.toLocaleString()}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Re-admission review required</p>
            </div>
          </div>

          {/* Daily Collections & Defaulters Table Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Daily Collections */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Recent Daily Collections Log</h3>
              {reports.dailyCollections.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">No recent daily collections recorded yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {reports.dailyCollections.map((d, i) => (
                    <div key={i} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{d.date}</div>
                        <div className="text-[11px] text-slate-400">{d.count} transactions recorded</div>
                      </div>
                      <span className="font-extrabold text-emerald-700 text-sm">
                        PKR {d.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Defaulters List */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Current Fee Defaulters List</h3>
              {reports.defaulters.length === 0 ? (
                <div className="p-8 text-center bg-emerald-50/60 rounded-xl border border-emerald-100 flex flex-col items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <p className="text-xs font-bold text-emerald-900">No defaulters found.</p>
                  <p className="text-[11px] text-slate-500">All student fee vouchers are fully cleared or up-to-date.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {reports.defaulters.map((def, i) => (
                    <div key={i} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{def.studentName} ({def.rollNo})</div>
                        <div className="text-[11px] text-red-600 font-semibold">{def.overdueDays} days past due date ({def.invoiceNo})</div>
                      </div>
                      <span className="font-extrabold text-red-700 text-sm">
                        PKR {def.balance.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Bulk Generate Invoices */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Financial Invoicing</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Bulk Generate Batch Invoices</h3>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">✕</button>
            </div>

            <form onSubmit={handleBulkGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Select Fee Structure Template</label>
                <select
                  value={bulkStructureId}
                  onChange={(e) => setBulkStructureId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-blue-900 focus:outline-none bg-white"
                >
                  {feeStructures.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name} — PKR {f.totalAmount.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Invoice Due Date</label>
                <input
                  type="date"
                  required
                  value={bulkDueDate}
                  onChange={(e) => setBulkDueDate(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-900 focus:outline-none"
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600">
                This will automatically generate customized invoice records with unique numbers (e.g. INV-2026-XXXX) for all {students.length} currently enrolled students in the batch.
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bulkSubmitting}
                  className="flex-1 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm shadow-md cursor-pointer disabled:opacity-50"
                >
                  {bulkSubmitting ? 'Generating...' : 'Confirm & Generate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Record Payment Modal */}
      {isPaymentModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Cashier Desk</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Record Fee Payment</h3>
                <p className="text-xs text-slate-500">Student: {selectedInvoice.studentName} ({selectedInvoice.invoiceNumber})</p>
              </div>
              <button onClick={() => setIsPaymentModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">✕</button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Amount Paid (PKR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={selectedInvoice.balance}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                  <span className="text-[11px] text-slate-400">Total balance: PKR {selectedInvoice.balance.toLocaleString()}</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Payment Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as any)}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white font-medium"
                  >
                    <option value="Cash">Cash (Counter)</option>
                    <option value="Bank Transfer">Bank Transfer (Direct)</option>
                    <option value="JazzCash/EasyPaisa">JazzCash / EasyPaisa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Transaction / Deposit Reference</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="e.g. Bank Challan # or JazzCash TID"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Remarks / Note</label>
                <input
                  type="text"
                  value={payRemarks}
                  onChange={(e) => setPayRemarks(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paySubmitting}
                  className="flex-1 flex justify-center items-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm shadow-md cursor-pointer disabled:opacity-50"
                >
                  {paySubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
                  <span>Record & Generate Receipt</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Concessions Modal */}
      {isConcessionModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Scholarship & Waivers</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Apply Fee Concession</h3>
                <p className="text-xs text-slate-500">Student: {selectedInvoice.studentName}</p>
              </div>
              <button onClick={() => setIsConcessionModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">✕</button>
            </div>

            <form onSubmit={handleConcessionSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Concession Type</label>
                  <select
                    value={concType}
                    onChange={(e) => setConcType(e.target.value as any)}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none bg-white font-medium"
                  >
                    <option value="Merit">Merit Scholarship</option>
                    <option value="Sibling">Sibling Discount</option>
                    <option value="Need-Based">Need-Based Assistance</option>
                    <option value="Special Waiver">Special Board Waiver</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Deduction Amount (PKR)</label>
                  <input
                    type="number"
                    required
                    min={500}
                    max={selectedInvoice.subtotal}
                    value={concAmount}
                    onChange={(e) => setConcAmount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Approval Justification</label>
                <textarea
                  rows={3}
                  required
                  value={concReason}
                  onChange={(e) => setConcReason(e.target.value)}
                  placeholder="e.g. Sibling studying in senior cadet batch"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConcessionModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={concSubmitting}
                  className="flex-1 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl text-sm shadow-md cursor-pointer disabled:opacity-50"
                >
                  {concSubmitting ? 'Applying...' : 'Approve Concession'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Override Modal */}
      {isOverrideModalOpen && selectedStudentForOverride && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Special Authorization</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Grant Exam Sitting Override</h3>
                <p className="text-xs text-slate-500">Student: {selectedStudentForOverride.studentName} ({selectedStudentForOverride.rollNo})</p>
              </div>
              <button onClick={() => setIsOverrideModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Reason for Administrative Override</label>
                <input
                  type="text"
                  required
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Allowed for Midterms only upon parent undertaking"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Override Expiry Date</label>
                <input
                  type="date"
                  required
                  value={overrideExpiry}
                  onChange={(e) => setOverrideExpiry(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOverrideModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm shadow-md cursor-pointer"
                >
                  Authorize Temporary Exemption
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: Create Individual Invoice Modal */}
      <CreateIndividualInvoiceModal 
        isOpen={isIndividualModalOpen}
        onClose={() => setIsIndividualModalOpen(false)}
        students={students}
        onInvoiceCreated={() => {
          showNotification('Individual fee invoice created successfully!');
          loadAllData();
        }}
        currentUserId={userData?.uid}
        currentUserName={userData?.displayName}
      />
    </div>
  );
}
