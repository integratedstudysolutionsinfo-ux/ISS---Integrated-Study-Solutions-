import React, { useState, useEffect, useRef } from 'react';
import { 
  QrCode, 
  Search, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  User, 
  ShieldAlert, 
  Calendar, 
  MapPin, 
  Camera, 
  CameraOff, 
  Ticket, 
  Check, 
  Loader2,
  RefreshCw
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  EventPassRequest, 
  UpcomingEvent, 
  fetchAllEventPassRequests, 
  fetchUpcomingEvents, 
  markEventPassCheckedIn 
} from '../../services/calendarEventService';

export default function GatekeeperScanner() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [passRequests, setPassRequests] = useState<EventPassRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Scanner state
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const scannerId = 'gate-qr-reader';

  // Selected / Scanned pass for detailed display
  const [selectedPass, setSelectedPass] = useState<EventPassRequest | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Stats
  const [stats, setStats] = useState({
    totalApproved: 0,
    totalAdmitted: 0,
    totalPending: 0
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [evts, passes] = await Promise.all([
        fetchUpcomingEvents(),
        fetchAllEventPassRequests()
      ]);
      setEvents(evts);
      setPassRequests(passes);
      calculateStats(passes, selectedEventId);
    } catch (err) {
      console.error('Error loading scanner data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const calculateStats = (passes: EventPassRequest[], eventId: string) => {
    const filtered = eventId === 'all' ? passes : passes.filter(p => p.eventId === eventId);
    setStats({
      totalApproved: filtered.filter(p => p.status === 'approved').length,
      totalAdmitted: filtered.filter(p => p.status === 'approved' && p.checkedIn === true).length,
      totalPending: filtered.filter(p => p.status === 'approved' && !p.checkedIn).length
    });
  };

  const handleEventChange = (eventId: string) => {
    setSelectedEventId(eventId);
    calculateStats(passRequests, eventId);
    setSelectedPass(null);
    setMessage(null);
  };

  // Start QR scanning
  const startScanning = async () => {
    setScanError(null);
    setMessage(null);
    setIsScanning(true);
    
    // Give DOM a small tick to render the scanner container div
    setTimeout(async () => {
      try {
        const html5Qrcode = new Html5Qrcode(scannerId);
        html5QrcodeRef.current = html5Qrcode;

        await html5Qrcode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 }
          },
          (decodedText) => {
            handleDecodedText(decodedText);
          },
          (errorMessage) => {
            // Quietly ignore scan frame failures (normal behavior)
          }
        );
      } catch (err: any) {
        console.error('Camera access error:', err);
        const isNotAllowed = err.name === 'NotAllowedError' || err.message?.includes('Permission denied') || err.message?.includes('NotAllowedError') || err.message?.includes('userMedia');
        if (isNotAllowed) {
          setScanError('IFRAME_PERMISSION_DENIED');
        } else {
          setScanError(err.message || 'Could not access camera. Please ensure permissions are granted.');
        }
        setIsScanning(false);
      }
    }, 100);
  };

  const stopScanning = async () => {
    if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
      try {
        await html5QrcodeRef.current.stop();
        html5QrcodeRef.current = null;
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
        html5QrcodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Parse QR string
  const handleDecodedText = async (text: string) => {
    // Try to stop scanner first on successful scan to avoid double scan
    await stopScanning();
    setMessage(null);

    let parsedPassNo = '';
    try {
      const obj = JSON.parse(text);
      if (obj.docType === 'INSTITUTIONAL_EVENT_PASS' && obj.passNo) {
        parsedPassNo = obj.passNo;
      }
    } catch {
      // Direct raw text or pass number fallback
      if (text.startsWith('PASS-EVT-')) {
        parsedPassNo = text;
      }
    }

    if (!parsedPassNo) {
      setMessage({ type: 'error', text: 'Invalid QR code. This is not a recognized ISS event pass.' });
      return;
    }

    processLookup(parsedPassNo);
  };

  // Search / Lookup logic
  const processLookup = (query: string) => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return;

    // Find in fetched list
    const found = passRequests.find(p => {
      const pNo = (p.passNo || '').toLowerCase();
      const sId = (p.studentId || '').toLowerCase();
      const cnic = (p.cnic || '').replace(/[^0-9]/g, '');
      const cleanInput = cleanQuery.replace(/[^0-9a-z\-]/g, '');

      return pNo === cleanQuery || 
             sId === cleanQuery || 
             cnic === cleanInput.replace(/[^0-9]/g, '') ||
             p.studentName.toLowerCase().includes(cleanQuery);
    });

    if (found) {
      setSelectedPass(found);
      setMessage(null);
    } else {
      setSelectedPass(null);
      setMessage({ type: 'error', text: `No active event pass found matching "${query}".` });
    }
  };

  // Perform Gate Check-In/Admittance
  const handleAdmitStudent = async () => {
    if (!selectedPass) return;
    
    try {
      setActionLoading(true);
      await markEventPassCheckedIn(selectedPass.id, 'Official Gatekeeper');
      
      // Update local states
      const updatedPasses = passRequests.map(p => {
        if (p.id === selectedPass.id) {
          return { ...p, checkedIn: true, checkedInAt: new Date().toISOString(), checkedInBy: 'Official Gatekeeper' };
        }
        return p;
      });

      setPassRequests(updatedPasses);
      setSelectedPass({ 
        ...selectedPass, 
        checkedIn: true, 
        checkedInAt: new Date().toISOString(), 
        checkedInBy: 'Official Gatekeeper' 
      });

      calculateStats(updatedPasses, selectedEventId);
      setMessage({ type: 'success', text: `SUCCESS: ${selectedPass.studentName} has been admitted to the hall!` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Check-in failed. Please retry.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Simulated Test Scan (for Sandbox/Mock testing)
  const handleSimulatedScan = () => {
    // Find any approved but not checked-in pass
    const candidates = passRequests.filter(p => p.status === 'approved' && !p.checkedIn);
    if (candidates.length === 0) {
      setMessage({ type: 'error', text: 'No approved pending passes available for simulation. Please approve a pass request first!' });
      return;
    }
    const randomPass = candidates[Math.floor(Math.random() * candidates.length)];
    
    // Create official payload matching eventPassPdfGenerator QR definition
    const mockPayload = {
      docType: 'INSTITUTIONAL_EVENT_PASS',
      passNo: randomPass.passNo,
      eventTitle: randomPass.eventTitle,
      eventDate: randomPass.eventDate,
      venue: randomPass.venue,
      studentName: randomPass.studentName,
      cnic: randomPass.cnic,
      studentId: randomPass.studentId,
      status: randomPass.status,
      verifiedAt: new Date().toISOString()
    };

    handleDecodedText(JSON.stringify(mockPayload));
  };

  const filteredPasses = selectedEventId === 'all' 
    ? passRequests 
    : passRequests.filter(p => p.eventId === selectedEventId);

  return (
    <div className="space-y-6">
      
      {/* Top Header Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-md">
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-10 -translate-y-10 pointer-events-none">
          <QrCode className="w-64 h-64 text-white" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold uppercase tracking-wider">
              <span>Security Desk Console</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-black">Gatekeeper Pass Scanner</h1>
            <p className="text-xs text-slate-300 max-w-xl">
              Scan official student event entrance passes in real-time, verify active academic enrollment status, and control admissions at the hall gate.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button 
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold rounded-xl transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Reload Records
            </button>
            <button 
              onClick={handleSimulatedScan}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md transition"
            >
              <Ticket className="w-3.5 h-3.5" />
              Simulate QR Scan
            </button>
          </div>
        </div>
      </div>

      {/* Select Active Event Filter & Stats Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Active Event Filter Selector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 lg:col-span-1">
          <label className="text-xs font-bold uppercase text-slate-500 block">Select Active Gate Event</label>
          <select
            value={selectedEventId}
            onChange={(e) => handleEventChange(e.target.value)}
            className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-900 transition"
          >
            <option value="all">🌐 All Upcoming Events (Auto-Detect)</option>
            {events.map(e => (
              <option key={e.id} value={e.id}>
                📅 {e.title} ({e.eventDate})
              </option>
            ))}
          </select>
          <span className="text-[10px] text-slate-400 block italic leading-relaxed">
            Note: Selecting a specific event ensures only passes issued for that event will be marked as verified at the gate.
          </span>
        </div>

        {/* Live Gate Counters */}
        <div className="lg:col-span-2 grid grid-cols-3 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-blue-700 font-extrabold uppercase tracking-wider block">Total Approved Passes</span>
            <span className="text-2xl sm:text-3xl font-black text-blue-900 block mt-1">{stats.totalApproved}</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-wider block">Admitted / Checked In</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-900 block mt-1">{stats.totalAdmitted}</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-slate-600 font-extrabold uppercase tracking-wider block">Remaining Entries</span>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block mt-1">{stats.totalPending}</span>
          </div>
        </div>

      </div>

      {/* Main Scanner Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Scanner & Search Input (8 Columns) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Active Camera Scanner / Toggle */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-900" />
                Live Camera QR Scanner
              </span>
              
              {isScanning ? (
                <button
                  onClick={stopScanning}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-bold transition"
                >
                  <CameraOff className="w-3 h-3" />
                  Turn Off
                </button>
              ) : (
                <button
                  onClick={startScanning}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold transition"
                >
                  <Camera className="w-3 h-3" />
                  Turn On Camera
                </button>
              )}
            </div>

            <div className="p-6 flex flex-col items-center justify-center min-h-[260px] bg-slate-950 relative">
              {isScanning ? (
                <div className="w-full max-w-[280px] overflow-hidden rounded-xl border-2 border-dashed border-blue-500 relative">
                  <div id={scannerId} className="w-full"></div>
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-2 border-emerald-500 rounded-lg animate-pulse opacity-40"></div>
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-3 p-6">
                  <div className="w-14 h-14 bg-slate-900 rounded-full flex items-center justify-center text-slate-400 mx-auto">
                    <QrCode className="w-7 h-7" />
                  </div>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Camera is currently turned off. Switch on the camera feed or use the search bar to look up pass details manually.
                  </p>
                  <button
                    onClick={startScanning}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow transition"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Activate Camera
                  </button>
                </div>
              )}

              {scanError && (
                <div className="absolute inset-x-4 bottom-4 p-4 bg-slate-900 border border-rose-800 text-rose-200 rounded-xl space-y-2 text-center shadow-lg z-20">
                  {scanError === 'IFRAME_PERMISSION_DENIED' ? (
                    <div className="space-y-3">
                      <p className="text-[10px] leading-relaxed font-semibold text-slate-100">
                        🔒 Secure Sandbox Restriction:<br />
                        Browsers block camera access inside nested preview iframes. Click below to open the application directly in a new window where standard camera permission prompts are fully supported.
                      </p>
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-xl shadow-md transition"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Open App in New Tab
                      </a>
                    </div>
                  ) : (
                    <p className="text-[10px] font-semibold">{scanError}</p>
                  )}
                  <button 
                    onClick={() => setScanError(null)} 
                    className="text-[9px] text-slate-400 hover:text-slate-300 underline font-bold block mx-auto pt-1"
                  >
                    Dismiss Warning
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Manual Search Lookup */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <span className="text-xs font-bold text-slate-900 block">Manual Pass Verification / Lookup</span>
            
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                processLookup(searchQuery);
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Enter Pass No, CNIC, or Student ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-900 transition"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition shrink-0"
              >
                Lookup
              </button>
            </form>
            <span className="text-[10px] text-slate-400 block leading-relaxed">
              💡 Pro Tip: Search "ISS-2026-" followed by student digits to query active student passes quickly.
            </span>
          </div>

        </div>

        {/* Right Side: Verification Details Panel (7 Columns) */}
        <div className="lg:col-span-7">
          
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[420px] flex flex-col justify-between">
            
            <div className="space-y-6">
              
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">Entrance Pass Verification Card</h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Live Security Feed</span>
              </div>

              {/* Status / Alert Message */}
              {message && (
                <div className={`p-4 rounded-xl text-xs flex items-start gap-2.5 ${
                  message.type === 'success' 
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold' 
                    : 'bg-rose-50 border border-rose-200 text-rose-900 font-semibold'
                }`}>
                  {message.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>{message.text}</div>
                </div>
              )}

              {/* Verified Pass Display */}
              {selectedPass ? (
                <div className="space-y-6">
                  
                  {/* Validation Banner Indicator */}
                  {selectedPass.status !== 'approved' ? (
                    <div className="p-4 bg-rose-50 border-2 border-rose-200 rounded-xl flex items-center gap-3">
                      <ShieldAlert className="w-6 h-6 text-rose-600" />
                      <div>
                        <span className="text-[9px] uppercase font-bold text-rose-600 tracking-wider">Access Blocked</span>
                        <h4 className="font-bold text-xs text-rose-950 mt-0.5">Pass Status: {selectedPass.status.toUpperCase()}</h4>
                        <p className="text-[10px] text-rose-800">This pass is not approved. Do not allow entry to the exam / event hall.</p>
                      </div>
                    </div>
                  ) : selectedPass.checkedIn ? (
                    <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl flex items-center gap-3">
                      <AlertTriangle className="w-6 h-6 text-amber-600" />
                      <div>
                        <span className="text-[9px] uppercase font-bold text-amber-700 tracking-wider">Duplicate Entry Warning</span>
                        <h4 className="font-bold text-xs text-amber-950 mt-0.5">ALREADY CHECKED IN</h4>
                        <p className="text-[10px] text-amber-800">
                          This pass was checked in at <strong>{new Date(selectedPass.checkedInAt || '').toLocaleTimeString()}</strong> by {selectedPass.checkedInBy || 'Gatekeeper'}.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-xl flex items-center gap-3">
                      <Check className="w-6 h-6 text-emerald-600" />
                      <div>
                        <span className="text-[9px] uppercase font-bold text-emerald-700 tracking-wider">Verification Complete</span>
                        <h4 className="font-bold text-xs text-emerald-950 mt-0.5">ENTRY PASS APPROVED</h4>
                        <p className="text-[10px] text-emerald-800">Pass is genuine, active, and pending hall entrance.</p>
                      </div>
                    </div>
                  )}

                  {/* Student & Pass Metadata Sheet */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
                    
                    <div className="md:col-span-2 flex items-center gap-3 pb-3 border-b border-slate-200">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-900 shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-sm">{selectedPass.studentName}</h4>
                        <span className="text-[10px] font-semibold text-slate-400">Student ID: {selectedPass.studentId}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Official Pass No:</span>
                      <span className="font-mono font-bold text-blue-900">{selectedPass.passNo}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">CNIC Number:</span>
                      <span className="font-mono font-bold text-slate-800">{selectedPass.cnic}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Father's Name:</span>
                      <span className="font-bold text-slate-800">{selectedPass.fatherName}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Enrolled Program:</span>
                      <span className="font-bold text-slate-800">{selectedPass.enrolledProgram || 'Academic Coaching'}</span>
                    </div>

                    <div className="md:col-span-2 pt-3 border-t border-slate-200 space-y-2">
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Issued Event Target
                      </span>
                      <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                        <h5 className="font-bold text-slate-900">{selectedPass.eventTitle}</h5>
                        <p className="text-[10px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {selectedPass.eventDate} ({selectedPass.eventTime})</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {selectedPass.venue}</span>
                        </p>
                      </div>
                    </div>

                  </div>

                </div>
              ) : (
                <div className="text-center py-16 space-y-3">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto">
                    <Ticket className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-600">Pending Gate Verification</h4>
                  <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                    Scan a student entry pass barcode / QR code or search by pass number to inspect clearance, approval records, and check-in history.
                  </p>
                </div>
              )}

            </div>

            {/* Bottom Actions Row */}
            {selectedPass && (
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <button
                  onClick={() => {
                    setSelectedPass(null);
                    setMessage(null);
                  }}
                  className="px-4 py-2 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-xl transition"
                >
                  Clear Sheet
                </button>

                {selectedPass.status === 'approved' && !selectedPass.checkedIn && (
                  <button
                    onClick={handleAdmitStudent}
                    disabled={actionLoading}
                    className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow transition"
                  >
                    {actionLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    Mark Admitted / Checked-In
                  </button>
                )}
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
