import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  CommunicationDocket, 
  DocketTimelineEvent, 
  DocketCategory, 
  DocketPriority, 
  DocketStatus,
  ActionType,
  DocketAttachment 
} from '../types/communication';

export interface CurrentActorInfo {
  uid: string;
  name: string;
  email: string;
  role: 'student' | 'teacher' | 'subadmin' | 'superadmin' | 'admin';
  department?: string;
}

export function generateDocketNumber(): string {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(10000 + Math.random() * 90000); // 5 digits
  return `ISS-DOC-${year}-${randomSuffix}`;
}

export function getDefaultDepartmentForCategory(category: DocketCategory): string {
  switch (category) {
    case 'Fee & Financial Concession':
      return 'Accounts & Finance';
    case 'Academic Grievance':
    case 'Examination Review':
      return 'Admissions Department'; // or Student Affairs / Academic wing
    case 'Leave of Absence':
    case 'General Administrative Petition':
      return 'Student Affairs';
    case 'Certificate / Document Request':
      return 'General Operations';
    case 'Faculty Operational Memo':
      return 'General Operations';
    default:
      return 'Student Affairs';
  }
}

export function cleanFirestorePayload<T extends Record<string, any>>(obj: T): T {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    if (value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date) && typeof (value as any).toMillis !== 'function') {
      cleaned[key] = cleanFirestorePayload(value);
    } else if (Array.isArray(value)) {
      cleaned[key] = value.map(v => (v !== null && typeof v === 'object') ? cleanFirestorePayload(v) : v);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

/**
 * 1. Create a new petition or docket
 */
export async function createCommunicationDocket(data: {
  title: string;
  category: DocketCategory;
  priority: DocketPriority;
  description: string;
  originator: CurrentActorInfo;
  originatorRollNo?: string;
  originatorProgram?: string;
  originatorPhone?: string;
  departmentTarget?: string;
  attachments?: (string | DocketAttachment)[];
}): Promise<string> {
  try {
    const docketRef = doc(collection(db, 'communication_dockets'));
    const docketNumber = generateDocketNumber();
    const department = data.departmentTarget || getDefaultDepartmentForCategory(data.category);

    const initialEvent: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: data.originator.uid || '',
      actorName: data.originator.name || '',
      actorEmail: data.originator.email || '',
      actorRole: data.originator.role,
      actorDepartment: data.originator.department || '',
      action: 'CREATED',
      fromStage: 'Drafting',
      toStage: `${department} Triage`,
      remarks: 'Docket originated and submitted for formal institutional review.',
      attachments: data.attachments || [],
      createdAt: new Date().toISOString()
    };

    const newDocket: any = {
      id: docketRef.id,
      docketNumber,
      title: data.title.trim(),
      category: data.category,
      priority: data.priority,
      description: data.description.trim(),
      originatorUid: data.originator.uid || '',
      originatorEmail: data.originator.email.toLowerCase().trim(),
      originatorName: data.originator.name.trim(),
      originatorRole: data.originator.role,
      originatorRollNo: data.originatorRollNo ? data.originatorRollNo.trim() : '',
      originatorProgram: data.originatorProgram ? data.originatorProgram.trim() : '',
      originatorPhone: data.originatorPhone ? data.originatorPhone.trim() : '',
      departmentTarget: department,
      currentStage: `${department} Triage`,
      status: 'submitted',
      attachments: data.attachments || [],
      timeline: [cleanFirestorePayload(initialEvent)],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(docketRef, cleanFirestorePayload(newDocket));
    return docketRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'communication_dockets');
    throw err;
  }
}

/**
 * 2. Subscribe to dockets in real-time with role-based filtering
 */
export function subscribeToDockets(
  actor: CurrentActorInfo,
  isSuperAdmin: boolean,
  callback: (dockets: CommunicationDocket[]) => void,
  errorCallback?: (err: any) => void
): () => void {
  const colRef = collection(db, 'communication_dockets');
  const q = query(colRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const allDockets: CommunicationDocket[] = snapshot.docs.map(docSnap => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ...d,
          timeline: Array.isArray(d.timeline) ? d.timeline : []
        } as CommunicationDocket;
      });

      // Role-Based Authority Scoping:
      if (isSuperAdmin) {
        // Super Admin sees all institution-wide dockets
        callback(allDockets);
      } else if (actor.role === 'subadmin' || actor.role === 'admin') {
        // Sub-Admin sees dockets targeted to their department, forwarded to them, or originated by them
        const userDept = (actor.department || '').toLowerCase().trim();
        const userEmail = actor.email.toLowerCase().trim();

        const filtered = allDockets.filter(docItem => {
          const targetDept = (docItem.departmentTarget || '').toLowerCase().trim();
          const isDeptMatch = userDept && targetDept.includes(userDept);
          const isAssignedToUser = docItem.currentAssigneeEmail?.toLowerCase().trim() === userEmail;
          const isOriginator = docItem.originatorEmail?.toLowerCase().trim() === userEmail;
          const isGeneralOps = userDept.includes('general') || targetDept.includes('general');
          return isDeptMatch || isAssignedToUser || isOriginator || isGeneralOps;
        });

        callback(filtered);
      } else {
        // Students & Faculty see dockets they originated, or where their rollNo/email matches
        const userEmail = actor.email.toLowerCase().trim();
        const userUid = actor.uid;

        const filtered = allDockets.filter(docItem => {
          return (
            docItem.originatorUid === userUid ||
            docItem.originatorEmail?.toLowerCase().trim() === userEmail
          );
        });

        callback(filtered);
      }
    },
    (err) => {
      console.error('Docket subscription listener error:', err);
      if (errorCallback) errorCallback(err);
    }
  );
}

/**
 * 3. Forward docket to higher authority or another department
 */
export async function forwardDocket(
  docket: CommunicationDocket,
  params: {
    toDepartment: string;
    targetOfficerEmail?: string;
    remarks: string;
    attachments?: (string | DocketAttachment)[];
    currentActor: CurrentActorInfo;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'FORWARDED',
      fromStage: docket.currentStage || '',
      toStage: `${params.toDepartment} Review`,
      remarks: params.remarks.trim(),
      attachments: params.attachments || [],
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];
    const mergedAttachments = [
      ...(docket.attachments || []),
      ...(params.attachments || [])
    ];

    await updateDoc(docketRef, cleanFirestorePayload({
      departmentTarget: params.toDepartment,
      currentStage: `${params.toDepartment} Review`,
      currentAssigneeEmail: params.targetOfficerEmail ? params.targetOfficerEmail.toLowerCase().trim() : '',
      forwardedBy: params.currentActor.name || '',
      endorsementNotes: params.remarks.trim(),
      status: 'forwarded' as DocketStatus,
      attachments: mergedAttachments,
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 4. Endorse docket with official remarks
 */
export async function endorseDocket(
  docket: CommunicationDocket,
  params: {
    remarks: string;
    attachments?: (string | DocketAttachment)[];
    currentActor: CurrentActorInfo;
    escalateToSuperAdmin?: boolean;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);
    const newStage = params.escalateToSuperAdmin ? 'Super Admin Sanction' : (docket.currentStage || 'Under Triage');

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'ENDORSED',
      fromStage: docket.currentStage || '',
      toStage: newStage,
      remarks: params.remarks.trim(),
      attachments: params.attachments || [],
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];
    const mergedAttachments = [
      ...(docket.attachments || []),
      ...(params.attachments || [])
    ];

    const updates: any = {
      endorsementNotes: params.remarks.trim(),
      status: params.escalateToSuperAdmin ? 'forwarded' : 'under_triage',
      currentStage: newStage,
      attachments: mergedAttachments,
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    };

    if (params.escalateToSuperAdmin) {
      updates.departmentTarget = 'Super Administration';
    }

    await updateDoc(docketRef, cleanFirestorePayload(updates));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 5. Request Revision from requester
 */
export async function requestRevisionOnDocket(
  docket: CommunicationDocket,
  params: {
    remarks: string;
    attachments?: (string | DocketAttachment)[];
    currentActor: CurrentActorInfo;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'REVISION_REQUESTED',
      fromStage: docket.currentStage || '',
      toStage: 'Pending Requester Revision',
      remarks: params.remarks.trim(),
      attachments: params.attachments || [],
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];
    const mergedAttachments = [
      ...(docket.attachments || []),
      ...(params.attachments || [])
    ];

    await updateDoc(docketRef, cleanFirestorePayload({
      status: 'needs_revision' as DocketStatus,
      currentStage: 'Pending Requester Revision',
      attachments: mergedAttachments,
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 6. Requester submits requested revision
 */
export async function submitDocketRevision(
  docket: CommunicationDocket,
  params: {
    additionalNotes: string;
    newAttachments?: (string | DocketAttachment)[];
    currentActor: CurrentActorInfo;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);

    const returnStage = `${docket.departmentTarget || 'Department'} Triage`;

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'REVISED',
      fromStage: 'Pending Requester Revision',
      toStage: returnStage,
      remarks: params.additionalNotes.trim(),
      attachments: params.newAttachments || [],
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];
    const combinedAttachments = [
      ...(docket.attachments || []),
      ...(params.newAttachments || [])
    ];

    await updateDoc(docketRef, cleanFirestorePayload({
      status: 'under_triage' as DocketStatus,
      currentStage: returnStage,
      attachments: combinedAttachments,
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 7. Approve and resolve docket
 */
export async function approveDocket(
  docket: CommunicationDocket,
  params: {
    resolutionSummary: string;
    remarks: string;
    attachments?: (string | DocketAttachment)[];
    currentActor: CurrentActorInfo;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'APPROVED',
      fromStage: docket.currentStage || '',
      toStage: 'Sanctioned & Resolved',
      remarks: params.remarks.trim(),
      attachments: params.attachments || [],
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];
    const mergedAttachments = [
      ...(docket.attachments || []),
      ...(params.attachments || [])
    ];

    await updateDoc(docketRef, cleanFirestorePayload({
      status: 'approved' as DocketStatus,
      currentStage: 'Sanctioned & Resolved',
      resolutionSummary: params.resolutionSummary.trim(),
      attachments: mergedAttachments,
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 8. Reject docket with mandatory policy reason
 */
export async function rejectDocket(
  docket: CommunicationDocket,
  params: {
    rejectionReason: string;
    remarks: string;
    currentActor: CurrentActorInfo;
  }
): Promise<void> {
  try {
    const docketRef = doc(db, 'communication_dockets', docket.id);

    const event: DocketTimelineEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      actorUid: params.currentActor.uid || '',
      actorName: params.currentActor.name || '',
      actorEmail: params.currentActor.email || '',
      actorRole: params.currentActor.role,
      actorDepartment: params.currentActor.department || '',
      action: 'REJECTED',
      fromStage: docket.currentStage || '',
      toStage: 'Rejected / Closed',
      remarks: `Grounds: ${params.rejectionReason.trim()} — ${params.remarks.trim()}`,
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(docket.timeline || []), cleanFirestorePayload(event)];

    await updateDoc(docketRef, cleanFirestorePayload({
      status: 'rejected' as DocketStatus,
      currentStage: 'Rejected / Closed',
      rejectionReason: params.rejectionReason.trim(),
      timeline: updatedTimeline,
      updatedAt: serverTimestamp()
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `communication_dockets/${docket.id}`);
    throw err;
  }
}

/**
 * 9. Delete docket (Restricted to Super Admin)
 */
export async function deleteDocket(docketId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'communication_dockets', docketId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `communication_dockets/${docketId}`);
    throw err;
  }
}
