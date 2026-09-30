import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Invoice, 
  PaymentRecord, 
  ExamEligibility 
} from '../../services/feeService';
import { fetchStudentProfile, StudentProfile } from '../../services/studentService';
import { generateInvoicePDF, generateReceiptPDF } from '../../utils/pdfGenerator';
import { 
  CreditCard, 
  Download, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Loader2, 
  Building2, 
  FileText 
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';

export default function StudentFeeLedger() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [eligibility, setEligibility] = useState<ExamEligibility | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubInvoices: (() => void) | undefined;
    let unsubPayments: (() => void) | undefined;
    let unsubEligibility: (() => void) | undefined;

    async function loadStudentFinancials() {
      if (!userData) return;
      try {
        const p = await fetchStudentProfile(userData.uid);
        setProfile(p);
        const targetStudentId = p?.studentId || 'st-1';

        // Universal student matcher function across Firestore collections
        const isStudentMatch = (item: any) => {
          if (!item) return false;
          if (item.studentId === targetStudentId || item.studentId === userData.uid || item.userId === userData.uid || item.studentId === 'st-1') return true;
          const recRoll = item.studentRollNo || item.rollNo;
          if (recRoll && p?.rollNo && (recRoll === p.rollNo || recRoll.includes(p.rollNo))) return true;
          if (item.studentEmail && p?.email && item.studentEmail.toLowerCase() === p.email.toLowerCase()) return true;
          return false;
        };

        // Real-time listener for Invoices
        unsubInvoices = onSnapshot(collection(db, 'invoices'), (snapshot) => {
          const allInvoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invoice));
          const myInvoices = allInvoices.filter(isStudentMatch);
          setInvoices(myInvoices);
        });

        // Real-time listener for Payments directly from 'payments' collection
        unsubPayments = onSnapshot(collection(db, 'payments'), (snapshot) => {
          const allPayments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentRecord));
          const myPayments = allPayments.filter(isStudentMatch);

          // Sort by paidAt descending (newest first)
          myPayments.sort((a, b) => {
            const timeA = new Date(a.paidAt || 0).getTime();
            const timeB = new Date(b.paidAt || 0).getTime();
            return timeB - timeA;
          });

          setPayments(myPayments);
        });

        // Real-time listener for Exam Eligibility
        unsubEligibility = onSnapshot(collection(db, 'exam_eligibility'), (snapshot) => {
          const allElig = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ExamEligibility));
          const myElig = allElig.find(isStudentMatch);
          setEligibility(myElig || null);
        });

      } catch (err) {
        console.error('Error fetching student fee ledger data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadStudentFinancials();

    return () => {
      if (unsubInvoices) unsubInvoices();
      if (unsubPayments) unsubPayments();
      if (unsubEligibility) unsubEligibility();
    };
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const primaryInvoice = invoices.length > 0 ? invoices[0] : null;
  const totalBilled = invoices.reduce((acc, i) => acc + (Number(i.totalAmount) || 0), 0);
  const totalPaid = invoices.reduce((acc, i) => acc + (Number(i.amountPaid) || 0), 0);
  const totalBalance = invoices
    .filter(i => i.status !== 'PAID' && i.status !== 'WAIVED')
    .reduce((acc, i) => acc + (Number(i.balance) || 0), 0);

  const nextDueDate = primaryInvoice ? primaryInvoice.dueDate : '2026-10-15';
  const isBlocked = totalBalance > 0 && eligibility && !eligibility.isEligible;

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-7 h-7 text-blue-900" />
          <span>Student Fee Ledger &amp; Invoicing</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review your official tuition breakdown, download verified bank vouchers, and track historical payment receipts.
        </p>
      </div>

      {/* Exam Block Warning / Clearance Banner */}
      {isBlocked ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex items-start gap-4 animate-in fade-in duration-200">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Examination Sitting &amp; Scorecard Access Blocked
            </h3>
            <p className="text-sm text-red-800 leading-relaxed">
              You are currently blocked from taking scheduled tests and viewing test results due to an outstanding fee balance of <strong>PKR {totalBalance.toLocaleString()}</strong>. Reason: <em>{eligibility?.blockReason || 'Outstanding Balance'}</em>. Please clear your dues or visit the ISS Accounts Office to restore full exam privileges.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs text-emerald-800 font-semibold leading-relaxed">
            Examination Eligibility Status: <strong>Cleared &amp; Active</strong>. Your account is in good financial standing with zero pending dues.
          </p>
        </div>
      )}

      {/* Summary Financial Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Invoiced</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">
            PKR {totalBilled.toLocaleString()}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">Current Session Total</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Paid</p>
          <h3 className="text-3xl font-extrabold text-emerald-600 mt-1">
            PKR {totalPaid.toLocaleString()}
          </h3>
          <p className="text-xs text-emerald-700 font-semibold mt-1">Acknowledged Collections</p>
        </div>

        {/* Color-Coded Balance Card */}
        <div className={`rounded-2xl p-6 shadow-xs border transition-all ${
          totalBalance === 0 
            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950' 
            : (totalPaid > 0 
                ? 'bg-amber-50/70 border-amber-200 text-amber-950' 
                : 'bg-red-50/70 border-red-200 text-red-950')
        }`}>
          <p className="text-xs font-bold uppercase tracking-wider opacity-80">Current Net Balance</p>
          <h3 className="text-3xl font-extrabold mt-1">
            PKR {totalBalance.toLocaleString()}
          </h3>
          <p className="text-xs font-bold mt-1">
            {totalBalance === 0 ? '✓ Dues Fully Cleared' : (totalPaid > 0 ? '⚠️ Partial Installment Due' : '❌ Immediate Payment Required')}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Next Due Date</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
            {nextDueDate}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1">Before late fee surcharge</p>
        </div>
      </div>

      {/* Active Invoices & Breakdown Card */}
      {primaryInvoice && (
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                Official Challan #{primaryInvoice.invoiceNumber}
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                {primaryInvoice.courseTitle}
              </h3>
              <p className="text-xs text-slate-500">
                Issued on {primaryInvoice.issueDate} · Due Date: {primaryInvoice.dueDate}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => generateInvoicePDF({
                  invoiceNumber: primaryInvoice.invoiceNumber,
                  issueDate: primaryInvoice.issueDate,
                  dueDate: primaryInvoice.dueDate,
                  studentName: primaryInvoice.studentName || profile?.fullName || 'Student',
                  rollNo: primaryInvoice.studentRollNo || profile?.rollNo || 'ISS-2026',
                  courseTitle: primaryInvoice.courseTitle,
                  items: primaryInvoice.items || [],
                  subtotal: primaryInvoice.subtotal,
                  concessionAmount: primaryInvoice.concessionAmount,
                  concessionReason: primaryInvoice.concessionReason,
                  totalAmount: primaryInvoice.totalAmount,
                  amountPaid: primaryInvoice.amountPaid,
                  balance: primaryInvoice.balance,
                  status: primaryInvoice.status
                })}
                className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>Download Invoice PDF</span>
              </button>
            </div>
          </div>

          {/* Itemized Table Breakdown */}
          <div className="p-6 space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Itemized Fee Breakdown</h4>
            <div className="divide-y divide-slate-100">
              {primaryInvoice.items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold text-slate-900">{item.name}</span>
                    <span className="text-xs text-slate-400 ml-2 capitalize">({item.type})</span>
                  </div>
                  <span className="font-bold text-slate-800">PKR {item.amount.toLocaleString()}</span>
                </div>
              ))}

              {primaryInvoice.concessionAmount > 0 && (
                <div className="py-3 flex items-center justify-between text-sm bg-emerald-50/60 -mx-6 px-6">
                  <div>
                    <span className="font-bold text-emerald-800">
                      Scholarship / Concession Deduction
                    </span>
                    <span className="text-xs text-emerald-600 block mt-0.5">
                      {primaryInvoice.concessionReason || 'Approved Merit/Sibling Waiver'}
                    </span>
                  </div>
                  <span className="font-extrabold text-emerald-700">
                    - PKR {primaryInvoice.concessionAmount.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500">
                Payment status: <strong className="uppercase text-slate-900">{primaryInvoice.status.replace('_', ' ')}</strong>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block font-bold uppercase">Net Payable After Concessions</span>
                <span className="text-2xl font-black text-slate-900">
                  PKR {primaryInvoice.totalAmount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment History Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-base">Payment History &amp; Verified Receipts</h3>
          <p className="text-xs text-slate-500">Historical records of paid tuition installments confirmed by ISS Finance.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Receipt #</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Amount Paid</th>
                <th className="py-3.5 px-6">Method / Ref</th>
                <th className="py-3.5 px-6">Received By</th>
                <th className="py-3.5 px-6">Balance After</th>
                <th className="py-3.5 px-6 text-right">Receipt PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {payments.length > 0 ? (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-blue-900">{p.receiptNumber}</td>
                    <td className="py-4 px-6 text-slate-600 text-xs">{p.paidAt}</td>
                    <td className="py-4 px-6 font-bold text-emerald-700">
                      PKR {p.amount.toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-700">
                      <span className="font-semibold">{p.method}</span>
                      <div className="text-[10px] text-slate-400 font-mono">{p.transactionRef || 'N/A'}</div>
                    </td>
                    <td className="py-4 px-6 text-xs text-slate-600">{p.receivedByName || 'ISS Finance'}</td>
                    <td className="py-4 px-6 text-xs font-semibold text-slate-800">
                      PKR {(p.balanceAfter ?? 0).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => generateReceiptPDF({
                          receiptNumber: p.receiptNumber,
                          paidAt: p.paidAt,
                          studentName: p.studentName || profile?.fullName || 'Student',
                          rollNo: p.rollNo || profile?.rollNo || 'ISS-2026',
                          invoiceNumber: p.invoiceNumber || 'INV-2026',
                          amount: p.amount,
                          method: p.method,
                          transactionRef: p.transactionRef,
                          receivedByName: p.receivedByName || 'ISS Finance',
                          balanceAfter: p.balanceAfter ?? 0,
                          remarks: p.remarks || 'Tuition Fee Payment'
                        })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500 italic">
                    No payment receipts recorded yet. Payments confirmed by ISS Accounts will appear here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
