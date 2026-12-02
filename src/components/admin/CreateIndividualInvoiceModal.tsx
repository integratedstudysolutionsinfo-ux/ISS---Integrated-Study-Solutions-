import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Search, 
  User, 
  Calendar, 
  FileText, 
  Calculator, 
  Bell, 
  Check, 
  Loader2, 
  DollarSign, 
  Tag, 
  Receipt,
  GraduationCap
} from 'lucide-react';
import { StudentProfile } from '../../services/studentService';
import { createIndividualInvoice } from '../../services/feeService';

interface LineItem {
  id: string;
  name: string;
  amount: number;
  quantity: number;
}

interface CreateIndividualInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: StudentProfile[];
  onInvoiceCreated: () => void;
  currentUserId?: string;
  currentUserName?: string;
}

const COMMON_FEE_DESCRIPTIONS = [
  'Monthly Tuition Fee',
  'Admission & Registration Fee',
  'Lab Charges & Materials',
  'Exam & Test Series Fee',
  'Transport / Hostel Charges',
  'Late Payment Fine',
  'Library & Resource Fee',
  'Prospectus & ID Card Fee'
];

export default function CreateIndividualInvoiceModal({
  isOpen,
  onClose,
  students,
  onInvoiceCreated,
  currentUserId,
  currentUserName
}: CreateIndividualInvoiceModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  
  // Invoice details
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Line items
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', name: 'Monthly Tuition Fee', amount: 35000, quantity: 1 }
  ]);

  // Discount & Tax
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState('');
  const [taxAmount, setTaxAmount] = useState<number>(0);
  
  // Additional options
  const [notes, setNotes] = useState('');
  const [sendNotification, setSendNotification] = useState(true);

  // Form submitting state
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Helper to generate new invoice number & default dates
  const generateDefaults = () => {
    const today = new Date();
    const tenDaysLater = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);

    const formattedToday = today.toISOString().split('T')[0];
    const formattedDue = tenDaysLater.toISOString().split('T')[0];
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newInvNum = `INV-${today.getFullYear()}-${randomNum}`;

    setInvoiceNumber(newInvNum);
    setIssueDate(formattedToday);
    setDueDate(formattedDue);
  };

  useEffect(() => {
    if (isOpen) {
      generateDefaults();
      setSelectedStudent(null);
      setSearchQuery('');
      setItems([{ id: '1', name: 'Monthly Tuition Fee', amount: 35000, quantity: 1 }]);
      setDiscountValue(0);
      setDiscountReason('');
      setTaxAmount(0);
      setNotes('');
      setSendNotification(true);
      setErrorMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Filtered students for searchable dropdown
  const filteredStudents = students.filter(s => {
    const q = searchQuery.toLowerCase();
    return (
      s.fullName?.toLowerCase().includes(q) ||
      s.rollNo?.toLowerCase().includes(q) ||
      s.courseTitle?.toLowerCase().includes(q) ||
      s.phone?.includes(q)
    );
  });

  // Calculate Subtotal
  const subtotal = items.reduce((acc, item) => acc + (Number(item.amount) || 0) * (Number(item.quantity) || 1), 0);

  // Calculate Discount Amount
  let computedDiscount = 0;
  if (discountType === 'percentage') {
    computedDiscount = Math.round((subtotal * (Number(discountValue) || 0)) / 100);
  } else {
    computedDiscount = Number(discountValue) || 0;
  }
  computedDiscount = Math.min(subtotal, computedDiscount);

  // Calculate Grand Total
  const grandTotal = Math.max(0, subtotal - computedDiscount + (Number(taxAmount) || 0));

  // Add Line Item
  const handleAddItem = () => {
    setItems([
      ...items,
      { id: String(Date.now()), name: 'Exam & Test Series Fee', amount: 5000, quantity: 1 }
    ]);
  };

  // Remove Line Item
  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems(items.filter(item => item.id !== id));
  };

  // Update Line Item
  const handleUpdateItem = (id: string, field: keyof LineItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedStudent) {
      setErrorMessage('Please search and select a student.');
      return;
    }

    if (items.some(i => !i.name.trim() || Number(i.amount) <= 0)) {
      setErrorMessage('Please ensure all line items have a valid description and positive amount.');
      return;
    }

    setSubmitting(true);
    try {
      await createIndividualInvoice({
        studentId: selectedStudent.studentId,
        userId: selectedStudent.userId,
        studentName: selectedStudent.fullName,
        studentRollNo: selectedStudent.rollNo,
        courseTitle: selectedStudent.courseTitle || 'Academy Program',
        invoiceNumber,
        issueDate,
        dueDate,
        items: items.map(i => ({
          name: i.name.trim(),
          amount: Number(i.amount),
          quantity: Number(i.quantity) || 1,
          total: (Number(i.amount) || 0) * (Number(i.quantity) || 1)
        })),
        subtotal,
        discountAmount: computedDiscount,
        discountReason: discountReason.trim() || '',
        tax: Number(taxAmount) || 0,
        totalAmount: grandTotal,
        notes: notes.trim() || '',
        sendNotification,
        createdBy: currentUserName || 'Admin'
      });

      onInvoiceCreated();
      onClose();
    } catch (err: any) {
      console.error('Create individual invoice failed:', err);
      setErrorMessage(err?.message || 'Failed to create individual invoice. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 font-['Poppins',sans-serif]">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-blue-950 to-blue-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold tracking-tight">Create Individual Fee Invoice</h3>
              <p className="text-xs text-blue-200">Issue a customized fee voucher to a specific student</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-xl font-medium">
              {errorMessage}
            </div>
          )}

          {/* Section A: Student Selection */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-900" />
              <span>A. Select Student *</span>
            </label>

            {selectedStudent ? (
              <div className="bg-white border border-blue-200 rounded-xl p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-900 text-amber-400 font-bold flex items-center justify-center text-sm border border-blue-800">
                    {selectedStudent.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{selectedStudent.fullName}</h4>
                    <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[11px] font-semibold">
                        {selectedStudent.rollNo}
                      </span>
                      <span>·</span>
                      <span className="text-blue-900 font-medium">{selectedStudent.courseTitle || 'Enrolled Program'}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="text-xs text-blue-900 hover:text-blue-700 font-semibold underline cursor-pointer"
                >
                  Change Student
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by student name, roll number, or phone..."
                    className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 transition-all"
                  />
                </div>

                <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 shadow-sm">
                  {filteredStudents.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500 text-center">No students match your query.</p>
                  ) : (
                    filteredStudents.map(student => (
                      <div 
                        key={student.studentId}
                        onClick={() => setSelectedStudent(student)}
                        className="p-3 hover:bg-blue-50/70 transition-colors cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{student.fullName}</div>
                          <div className="text-[11px] text-slate-500">Roll: {student.rollNo} · {student.courseTitle || 'Student'}</div>
                        </div>
                        <span className="text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                          Select
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Section B: Invoice Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                <span>Invoice Number</span>
              </label>
              <input 
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>Issue Date *</span>
              </label>
              <input 
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-semibold focus:outline-none focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-red-500" />
                <span>Due Date *</span>
              </label>
              <input 
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-semibold focus:outline-none focus:border-blue-900"
              />
            </div>
          </div>

          {/* Section C: Itemized Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-blue-900" />
                <span>C. Itemized Fee Breakdown *</span>
              </label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-bold text-blue-900 hover:text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-amber-600" />
                <span>Add Another Line Item</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3">Item Description</th>
                    <th className="p-3 w-32">Amount (PKR)</th>
                    <th className="p-3 w-20">Qty</th>
                    <th className="p-3 w-28 text-right">Total</th>
                    <th className="p-3 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {items.map((item, index) => {
                    const rowTotal = (Number(item.amount) || 0) * (Number(item.quantity) || 1);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-2.5">
                          <input 
                            type="text"
                            value={item.name}
                            onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                            list={`common-items-${item.id}`}
                            placeholder="e.g. Tuition Fee"
                            required
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 focus:bg-white"
                          />
                          <datalist id={`common-items-${item.id}`}>
                            {COMMON_FEE_DESCRIPTIONS.map(desc => (
                              <option key={desc} value={desc} />
                            ))}
                          </datalist>
                        </td>

                        <td className="p-2.5">
                          <input 
                            type="number"
                            min="0"
                            value={item.amount}
                            onChange={(e) => handleUpdateItem(item.id, 'amount', Number(e.target.value))}
                            required
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-900 focus:bg-white"
                          />
                        </td>

                        <td className="p-2.5">
                          <input 
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleUpdateItem(item.id, 'quantity', Number(e.target.value))}
                            required
                            className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-center text-slate-900 focus:outline-none focus:border-blue-900 focus:bg-white"
                          />
                        </td>

                        <td className="p-2.5 text-right font-bold text-slate-900 text-xs">
                          PKR {rowTotal.toLocaleString()}
                        </td>

                        <td className="p-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            disabled={items.length <= 1}
                            className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section D: Summary & Calculation Totals */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Concession & Tax Inputs */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Discount Type
                    </label>
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as 'fixed' | 'percentage')}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                    >
                      <option value="fixed">Fixed PKR</option>
                      <option value="percentage">Percentage (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Discount Value
                    </label>
                    <input 
                      type="number"
                      min="0"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(Number(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Discount Reason
                  </label>
                  <input 
                    type="text"
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    placeholder="e.g. Sibling Scholarship / Merit Exemption"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Tax / Surcharge (PKR)
                  </label>
                  <input 
                    type="number"
                    min="0"
                    value={taxAmount}
                    onChange={(e) => setTaxAmount(Number(e.target.value))}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Right Column: Final Totals Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-2">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-bold text-slate-900">PKR {subtotal.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between text-emerald-700">
                    <span>Concession / Discount:</span>
                    <span className="font-bold">- PKR {computedDiscount.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Tax / Additional Charges:</span>
                    <span className="font-bold">+ PKR {(Number(taxAmount) || 0).toLocaleString()}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-slate-800">Grand Total:</span>
                  <span className="text-xl font-extrabold text-blue-950">
                    PKR {grandTotal.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section E: Additional Notes & Notification Switch */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Notes & Remarks for Student</span>
              </label>
              <textarea 
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Please deposit fee at academy accounts office or online bank account."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs focus:outline-none focus:border-blue-900"
              />
            </div>

            <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-blue-900" />
                <div>
                  <span className="text-xs font-bold text-blue-950 block">Send Immediate Student Notification</span>
                  <p className="text-[11px] text-slate-600">Post an in-app circular and student alert upon voucher creation.</p>
                </div>
              </div>

              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input 
                  type="checkbox"
                  checked={sendNotification}
                  onChange={(e) => setSendNotification(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
              </label>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || !selectedStudent}
              className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl shadow-md transition-all text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Invoice...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-amber-400" />
                  <span>Create Individual Invoice</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
