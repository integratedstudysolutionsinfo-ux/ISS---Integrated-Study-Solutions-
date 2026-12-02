import { 
  collection, 
  getDocs, 
  getDoc,
  setDoc, 
  doc, 
  deleteDoc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { StudentProfile } from './studentService';

export interface FeeStructureItem {
  name: string;
  amount: number;
  type: 'one-time' | 'monthly' | 'per-term' | 'custom';
}

export interface FeeStructure {
  id: string;
  name: string;
  courseId: string;
  courseTitle?: string;
  items: FeeStructureItem[];
  totalAmount: number;
  isActive: boolean;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  studentId: string;
  userId?: string;
  studentName: string;
  studentRollNo: string;
  courseTitle: string;
  feeStructureId: string;
  items: FeeStructureItem[];
  issueDate: string;
  dueDate: string;
  subtotal: number;
  concessionAmount: number;
  concessionReason?: string;
  tax: number;
  totalAmount: number;
  amountPaid: number;
  balance: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'WAIVED';
  notes?: string;
  createdBy?: string;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  studentId: string;
  userId?: string;
  studentName: string;
  rollNo: string;
  studentRollNo?: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  method: 'Cash' | 'Bank Transfer' | 'JazzCash/EasyPaisa' | string;
  transactionRef: string;
  paidAt: string;
  receivedByUserId: string;
  receivedByName: string;
  balanceAfter: number;
  remarks: string;
}

export interface Concession {
  id: string;
  studentId: string;
  studentName: string;
  type: 'Merit' | 'Sibling' | 'Need-Based' | 'Special Waiver';
  discountType: 'percentage' | 'fixed';
  value: number;
  amount: number;
  reason: string;
  approvedByUserId: string;
  validUntil: string;
  isActive: boolean;
}

export interface ExamEligibility {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  isEligible: boolean;
  blockReason: string;
  outstandingAmount: number;
  overrideByUserId?: string;
  overrideReason?: string;
  overrideExpiry?: string;
}

// Fallback seed structures
const FALLBACK_FEE_STRUCTURES: FeeStructure[] = [
  {
    id: 'fs-mdcat-2026',
    name: 'MDCAT / FSc Pre-Medical 2026 Elite Batch',
    courseId: 'c3',
    courseTitle: 'MDCAT / FSc Pre-Medical Elite Coaching',
    items: [
      { name: 'Admission & Diagnostic Registration', amount: 15000, type: 'one-time' },
      { name: 'Tuition Fee (Q4 Semester)', amount: 45000, type: 'monthly' },
      { name: 'Laboratories, Mock Exam & Test Series Material', amount: 10000, type: 'per-term' }
    ],
    totalAmount: 70000,
    isActive: true
  },
  {
    id: 'fs-cadet-2026',
    name: 'Cadet College Entry Prep 2026 (Class 8th/9th)',
    courseId: 'c1',
    courseTitle: 'Cadet College Entry Test Prep (Class 8th/9th)',
    items: [
      { name: 'Prospectus, Enrollment & Diagnostic Kit', amount: 10000, type: 'one-time' },
      { name: 'Monthly Intensive Tuition', amount: 35000, type: 'monthly' },
      { name: 'GTO Ground Physical Conditioning & Library Fee', amount: 5000, type: 'monthly' }
    ],
    totalAmount: 50000,
    isActive: true
  }
];

const FALLBACK_INVOICES: Invoice[] = [
  {
    id: 'inv-1001',
    invoiceNumber: 'INV-2026-0001',
    studentId: 'st-1',
    studentName: 'Hamza Ahmed Khan',
    studentRollNo: 'ISS-2026-409',
    courseTitle: 'Cadet College Entry Test Prep',
    feeStructureId: 'fs-cadet-2026',
    items: [
      { name: 'Prospectus, Enrollment & Diagnostic Kit', amount: 10000, type: 'one-time' },
      { name: 'Monthly Intensive Tuition', amount: 35000, type: 'monthly' },
      { name: 'GTO Ground Physical Conditioning & Library Fee', amount: 5000, type: 'monthly' }
    ],
    issueDate: '2026-09-01',
    dueDate: '2026-09-15',
    subtotal: 50000,
    concessionAmount: 5000,
    concessionReason: 'Sibling Scholarship (Cadet College)',
    tax: 0,
    totalAmount: 45000,
    amountPaid: 45000,
    balance: 0,
    status: 'PAID'
  },
  {
    id: 'inv-1002',
    invoiceNumber: 'INV-2026-0002',
    studentId: 'st-2',
    studentName: 'Ayesha Malik',
    studentRollNo: 'ISS-2026-410',
    courseTitle: 'MDCAT / FSc Pre-Medical Elite Batch',
    feeStructureId: 'fs-mdcat-2026',
    items: [
      { name: 'Admission & Diagnostic Registration', amount: 15000, type: 'one-time' },
      { name: 'Tuition Fee (Q4 Semester)', amount: 45000, type: 'monthly' },
      { name: 'Laboratories, Mock Exam & Test Series Material', amount: 10000, type: 'per-term' }
    ],
    issueDate: '2026-09-10',
    dueDate: '2026-09-25',
    subtotal: 70000,
    concessionAmount: 10000,
    concessionReason: 'Merit Top Ranker Concession (Board 95%+)',
    tax: 0,
    totalAmount: 60000,
    amountPaid: 30000,
    balance: 30000,
    status: 'PARTIALLY_PAID'
  },
  {
    id: 'inv-1003',
    invoiceNumber: 'INV-2026-0003',
    studentId: 'st-3',
    studentName: 'Bilal Ahmed',
    studentRollNo: 'ISS-2026-411',
    courseTitle: 'Cadet College Entry Test Prep',
    feeStructureId: 'fs-cadet-2026',
    items: [
      { name: 'Prospectus, Enrollment & Diagnostic Kit', amount: 10000, type: 'one-time' },
      { name: 'Monthly Intensive Tuition', amount: 35000, type: 'monthly' },
      { name: 'GTO Ground Physical Conditioning & Library Fee', amount: 5000, type: 'monthly' }
    ],
    issueDate: '2026-08-20',
    dueDate: '2026-09-05',
    subtotal: 50000,
    concessionAmount: 0,
    tax: 0,
    totalAmount: 50000,
    amountPaid: 0,
    balance: 50000,
    status: 'OVERDUE'
  }
];

const FALLBACK_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-2001',
    receiptNumber: 'REC-2026-0001',
    studentId: 'st-1',
    studentName: 'Hamza Ahmed Khan',
    rollNo: 'ISS-2026-409',
    invoiceId: 'inv-1001',
    invoiceNumber: 'INV-2026-0001',
    amount: 45000,
    method: 'Bank Transfer',
    transactionRef: 'BAHL-9812401',
    paidAt: '2026-09-10',
    receivedByUserId: 'usr-admin',
    receivedByName: 'ISS Accounts Desk',
    balanceAfter: 0,
    remarks: 'Full clearance for September session via Bank Al Habib transfer.'
  },
  {
    id: 'pay-2002',
    receiptNumber: 'REC-2026-0002',
    studentId: 'st-2',
    studentName: 'Ayesha Malik',
    rollNo: 'ISS-2026-410',
    invoiceId: 'inv-1002',
    invoiceNumber: 'INV-2026-0002',
    amount: 30000,
    method: 'JazzCash/EasyPaisa',
    transactionRef: 'JC-884129',
    paidAt: '2026-09-22',
    receivedByUserId: 'usr-admin',
    receivedByName: 'ISS Cashier',
    balanceAfter: 30000,
    remarks: 'Installment 1 received. Remaining 30,000 due before month end.'
  }
];

const FALLBACK_ELIGIBILITY: ExamEligibility[] = [
  {
    id: 'st-1',
    studentId: 'st-1',
    studentName: 'Hamza Ahmed Khan',
    rollNo: 'ISS-2026-409',
    isEligible: true,
    blockReason: 'Fees Fully Cleared',
    outstandingAmount: 0
  },
  {
    id: 'st-2',
    studentId: 'st-2',
    studentName: 'Ayesha Malik',
    rollNo: 'ISS-2026-410',
    isEligible: true,
    blockReason: 'Under Partial Exemption Agreement',
    outstandingAmount: 30000,
    overrideByUserId: 'usr-admin',
    overrideReason: 'Allowed 2nd installment grace period until next week',
    overrideExpiry: '2026-10-15'
  },
  {
    id: 'st-3',
    studentId: 'st-3',
    studentName: 'Bilal Ahmed',
    rollNo: 'ISS-2026-411',
    isEligible: false,
    blockReason: 'Overdue Fee Balance of PKR 50,000 exceeds 30-day threshold',
    outstandingAmount: 50000
  }
];

// In-app Notification dispatcher (Decoupled from public announcements feed)
async function dispatchInAppNotification(_title: string, _content: string, _courseId = 'ALL') {
  // Payments & Invoices are strictly decoupled from Campus Announcements.
  // Announcements are reserved ONLY for manual circulars created by Admins.
  return;
}

// 1. Fee Structures
export async function fetchFeeStructures(): Promise<FeeStructure[]> {
  try {
    const snap = await getDocs(collection(db, 'fee_structures'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as FeeStructure));
    }
    return FALLBACK_FEE_STRUCTURES;
  } catch (err) {
    console.warn('Using fallback fee structures:', err);
    return FALLBACK_FEE_STRUCTURES;
  }
}

export async function saveFeeStructure(data: FeeStructure): Promise<void> {
  const id = data.id || `fs-${Date.now()}`;
  try {
    await setDoc(doc(db, 'fee_structures', id), { ...data, id }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `fee_structures/${id}`);
  }
}

// 2. Invoices
export async function fetchInvoices(studentId?: string): Promise<Invoice[]> {
  try {
    const source = studentId
      ? query(collection(db, 'invoices'), where('studentId', '==', studentId))
      : collection(db, 'invoices');
    const snap = await getDocs(source);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
  } catch (err) {
    console.warn('Error fetching invoices:', err);
    return [];
  }
}

export async function createInvoice(data: Invoice): Promise<void> {
  const id = data.id || `inv-${Date.now()}`;
  try {
    await setDoc(doc(db, 'invoices', id), { ...data, id }, { merge: true });
    await dispatchInAppNotification(
      `New Fee Invoice Generated: ${data.invoiceNumber}`,
      `Invoice for ${data.studentName} (${data.courseTitle}) amounting to PKR ${data.totalAmount.toLocaleString()} has been issued with Due Date ${data.dueDate}.`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `invoices/${id}`);
  }
}

export async function bulkGenerateInvoices(
  feeStructure: FeeStructure, 
  students: StudentProfile[], 
  dueDate: string
): Promise<number> {
  let count = 0;
  for (const student of students) {
    const invId = `inv-${Date.now()}-${count + 1}`;
    const invoiceNumber = `INV-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const subtotal = feeStructure.totalAmount;
    const totalAmount = subtotal;

    const newInvoice: Invoice = {
      id: invId,
      invoiceNumber,
      studentId: student.studentId,
      userId: student.userId,
      studentName: student.fullName,
      studentRollNo: student.rollNo,
      courseTitle: feeStructure.courseTitle || feeStructure.name,
      feeStructureId: feeStructure.id,
      items: [...feeStructure.items],
      issueDate: new Date().toISOString().split('T')[0],
      dueDate,
      subtotal,
      concessionAmount: 0,
      tax: 0,
      totalAmount,
      amountPaid: 0,
      balance: totalAmount,
      status: 'UNPAID'
    };

    try {
      await setDoc(doc(db, 'invoices', invId), newInvoice, { merge: true });
      count++;
    } catch (err) {
      console.warn('Bulk invoice save error:', err);
    }
  }

  await dispatchInAppNotification(
    `Bulk Invoices Generated: ${feeStructure.name}`,
    `Generated ${count} monthly fee vouchers for batch students. Due date set to ${dueDate}.`
  );

  return count;
}

export async function createIndividualInvoice(params: {
  studentId: string;
  userId?: string;
  studentName: string;
  studentRollNo: string;
  courseTitle: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: { name: string; amount: number; quantity: number; total: number }[];
  subtotal: number;
  discountAmount: number;
  discountReason?: string;
  tax: number;
  totalAmount: number;
  notes?: string;
  sendNotification: boolean;
  createdBy?: string;
}): Promise<void> {
  const invId = `inv-${Date.now()}`;
  const newInvoice: Invoice = {
    id: invId,
    invoiceNumber: params.invoiceNumber,
    studentId: params.studentId,
    userId: params.userId,
    studentName: params.studentName,
    studentRollNo: params.studentRollNo,
    courseTitle: params.courseTitle,
    feeStructureId: 'individual-custom',
    items: params.items.map(item => ({
      name: item.name,
      amount: item.amount,
      type: 'custom'
    })),
    issueDate: params.issueDate,
    dueDate: params.dueDate,
    subtotal: params.subtotal,
    concessionAmount: params.discountAmount,
    concessionReason: params.discountReason || '',
    tax: params.tax,
    totalAmount: params.totalAmount,
    amountPaid: 0,
    balance: params.totalAmount,
    status: 'UNPAID',
    notes: params.notes || '',
    createdBy: params.createdBy || 'Admin'
  };

  try {
    await setDoc(doc(db, 'invoices', invId), newInvoice, { merge: true });

    if (params.sendNotification) {
      const notifId = `notif-${Date.now()}`;
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        studentId: params.studentId,
        title: `Fee Voucher Issued: ${params.invoiceNumber}`,
        message: `An invoice of PKR ${params.totalAmount.toLocaleString()} has been issued for ${params.courseTitle}. Due date: ${params.dueDate}.`,
        type: 'invoice',
        read: false,
        createdAt: new Date().toISOString()
      }, { merge: true });

      await dispatchInAppNotification(
        `Individual Fee Voucher Issued: ${params.invoiceNumber}`,
        `Individual fee voucher #${params.invoiceNumber} (PKR ${params.totalAmount.toLocaleString()}) issued for ${params.studentName} (${params.studentRollNo}).`
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `invoices/${invId}`);
  }
}

// 3. Payments
export async function fetchPayments(studentId?: string): Promise<PaymentRecord[]> {
  try {
    const source = studentId
      ? query(collection(db, 'payments'), where('studentId', '==', studentId))
      : collection(db, 'payments');
    const snap = await getDocs(source);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentRecord));
  } catch (err) {
    console.warn('Error fetching payments:', err);
    return [];
  }
}

export async function recordPayment(payment: PaymentRecord, linkedInvoice: Invoice): Promise<void> {
  const payId = payment.id || `pay-${Date.now()}`;
  try {
    // Resolve the authenticated account owner from the invoice or its student profile.
    // Never substitute the Firestore student document ID for a Firebase Auth UID.
    let studentOwnerUid = linkedInvoice.userId || payment.userId;
    if (!studentOwnerUid && linkedInvoice.studentId) {
      const studentSnap = await getDoc(doc(db, 'students', linkedInvoice.studentId));
      if (studentSnap.exists()) {
        const studentData = studentSnap.data();
        studentOwnerUid = studentData.userId || studentData.uid;
      }
    }
    if (!studentOwnerUid) {
      throw new Error('This invoice is not linked to a student login account. Link the student profile to its account before recording payment.');
    }

    // 1. Prepare payment record with complete student and transaction fields
    const fullPaymentRecord = {
      ...payment,
      id: payId,
      studentId: payment.studentId || linkedInvoice.studentId,
      userId: studentOwnerUid,
      studentName: payment.studentName || linkedInvoice.studentName,
      rollNo: payment.rollNo || linkedInvoice.studentRollNo,
      studentRollNo: payment.studentRollNo || payment.rollNo || linkedInvoice.studentRollNo,
      receiptNumber: payment.receiptNumber,
      amount: Number(payment.amount),
      method: payment.method || 'Cash',
      transactionRef: payment.transactionRef || 'N/A',
      paidAt: payment.paidAt || new Date().toISOString().split('T')[0],
      receivedByName: payment.receivedByName || 'ISS Accounts Officer',
      balanceAfter: Number(payment.balanceAfter ?? 0),
      remarks: payment.remarks || '',
      invoiceId: linkedInvoice.id,
      invoiceNumber: linkedInvoice.invoiceNumber
    };

    // Save directly to 'payments' collection
    await setDoc(doc(db, 'payments', payId), fullPaymentRecord, { merge: true });

    // 2. Update Invoice balance and status
    const newAmountPaid = linkedInvoice.amountPaid + payment.amount;
    const newBalance = Math.max(0, linkedInvoice.totalAmount - newAmountPaid);
    let newStatus: Invoice['status'] = 'PARTIALLY_PAID';
    if (newBalance === 0) newStatus = 'PAID';
    else if (newAmountPaid === 0) newStatus = 'UNPAID';

    await setDoc(doc(db, 'invoices', linkedInvoice.id), {
      userId: studentOwnerUid,
      amountPaid: newAmountPaid,
      balance: newBalance,
      status: newStatus
    }, { merge: true });

    // 3. If balance is 0 or less, auto unblock exam eligibility!
    if (newBalance === 0) {
      await setDoc(doc(db, 'exam_eligibility', payment.studentId), {
        studentId: payment.studentId,
        studentName: payment.studentName || linkedInvoice.studentName,
        rollNo: payment.rollNo || linkedInvoice.studentRollNo,
        isEligible: true,
        blockReason: 'Fees Cleared',
        outstandingAmount: 0
      }, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `payments/${payId}`);
  }
}

// 4. Concessions
export async function fetchConcessions(studentId?: string): Promise<Concession[]> {
  try {
    const source = studentId
      ? query(collection(db, 'concessions'), where('studentId', '==', studentId))
      : collection(db, 'concessions');
    const snap = await getDocs(source);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Concession));
  } catch (err) {
    return [];
  }
}

export async function applyConcession(concession: Concession, invoice?: Invoice): Promise<void> {
  const concId = concession.id || `cnc-${Date.now()}`;
  try {
    await setDoc(doc(db, 'concessions', concId), { ...concession, id: concId }, { merge: true });

    if (invoice) {
      const deduction = concession.amount;
      const newTotal = Math.max(0, invoice.subtotal - deduction);
      const newBalance = Math.max(0, newTotal - invoice.amountPaid);
      const newStatus = newBalance === 0 ? 'PAID' : (invoice.amountPaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

      await setDoc(doc(db, 'invoices', invoice.id), {
        concessionAmount: deduction,
        concessionReason: `${concession.type} Concession: ${concession.reason}`,
        totalAmount: newTotal,
        balance: newBalance,
        status: newStatus
      }, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `concessions/${concId}`);
  }
}

// 5. Exam Eligibility
export async function fetchExamEligibility(studentId?: string): Promise<ExamEligibility[]> {
  try {
    const source = studentId
      ? query(collection(db, 'exam_eligibility'), where('studentId', '==', studentId))
      : collection(db, 'exam_eligibility');
    const snap = await getDocs(source);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as ExamEligibility));
  } catch (err) {
    console.warn('Error fetching exam eligibility:', err);
    return [];
  }
}

export async function updateExamEligibility(
  studentId: string, 
  isEligible: boolean, 
  blockReason: string,
  overrideReason?: string,
  overrideExpiry?: string,
  adminUserId = 'admin-user'
): Promise<void> {
  try {
    await setDoc(doc(db, 'exam_eligibility', studentId), {
      studentId,
      isEligible,
      blockReason,
      overrideByUserId: overrideReason ? adminUserId : null,
      overrideReason: overrideReason || null,
      overrideExpiry: overrideExpiry || null
    }, { merge: true });

    if (!isEligible) {
      await dispatchInAppNotification(
        `Exam Sitting Blocked: Student ${studentId}`,
        `Student ${studentId} has been restricted from examination modules due to: ${blockReason}.`
      );
    } else if (overrideReason) {
      await dispatchInAppNotification(
        `Exam Clearance Override Granted: Student ${studentId}`,
        `Administrative override granted: ${overrideReason} (Valid until: ${overrideExpiry || 'End of Term'}).`
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `exam_eligibility/${studentId}`);
  }
}

// 6. Financial Reports Calculation Helper
export interface FinancialReportsSummary {
  totalCollectedThisMonth: number;
  totalOutstanding: number;
  defaultersCount: number;
  totalInvoiced: number;
  dailyCollections: { date: string; amount: number; count: number }[];
  defaulters: { studentName: string; rollNo: string; overdueDays: number; balance: number; invoiceNo: string }[];
  agingReport: {
    bucket0to30: number;
    bucket31to60: number;
    bucket60plus: number;
  };
}

export async function fetchFinancialReports(): Promise<FinancialReportsSummary> {
  const [invoices, payments] = await Promise.all([
    fetchInvoices(),
    fetchPayments()
  ]);

  let totalCollectedThisMonth = 0;
  let totalOutstanding = 0;
  let totalInvoiced = 0;

  // Payments this month
  const currentYearMonth = new Date().toISOString().slice(0, 7); // '2026-09'
  payments.forEach(p => {
    if (p.paidAt && p.paidAt.startsWith(currentYearMonth)) {
      totalCollectedThisMonth += Number(p.amount) || 0;
    }
  });

  // Daily collections map
  const dailyMap: { [date: string]: { amount: number; count: number } } = {};
  payments.forEach(p => {
    const d = p.paidAt ? p.paidAt.split('T')[0] : new Date().toISOString().split('T')[0];
    if (!dailyMap[d]) dailyMap[d] = { amount: 0, count: 0 };
    dailyMap[d].amount += Number(p.amount) || 0;
    dailyMap[d].count += 1;
  });

  const dailyCollections = Object.keys(dailyMap)
    .sort()
    .reverse()
    .map(date => ({ date, amount: dailyMap[date].amount, count: dailyMap[date].count }));

  // Aging & Defaulters calculation
  const now = Date.now();
  const defaulters: FinancialReportsSummary['defaulters'] = [];
  let bucket0to30 = 0;
  let bucket31to60 = 0;
  let bucket60plus = 0;

  invoices.forEach(inv => {
    totalInvoiced += Number(inv.totalAmount) || 0;
    if (Number(inv.balance) > 0) {
      totalOutstanding += Number(inv.balance);
      const dueTime = new Date(inv.dueDate).getTime();
      const diffDays = Math.max(0, Math.floor((now - dueTime) / (1000 * 60 * 60 * 24)));

      if (diffDays > 0 || inv.status === 'OVERDUE') {
        defaulters.push({
          studentName: inv.studentName,
          rollNo: inv.studentRollNo,
          overdueDays: diffDays > 0 ? diffDays : 1,
          balance: Number(inv.balance),
          invoiceNo: inv.invoiceNumber
        });
      }

      if (diffDays <= 30) bucket0to30 += Number(inv.balance);
      else if (diffDays <= 60) bucket31to60 += Number(inv.balance);
      else bucket60plus += Number(inv.balance);
    }
  });

  return {
    totalCollectedThisMonth,
    totalOutstanding,
    defaultersCount: defaulters.length,
    totalInvoiced,
    dailyCollections,
    defaulters,
    agingReport: {
      bucket0to30,
      bucket31to60,
      bucket60plus
    }
  };
}
