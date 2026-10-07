export type DocketCategory = 
  | 'Academic Grievance'
  | 'Fee & Financial Concession'
  | 'Leave of Absence'
  | 'Certificate / Document Request'
  | 'Examination Review'
  | 'Faculty Operational Memo'
  | 'General Administrative Petition';

export type DocketStatus = 
  | 'submitted'
  | 'under_triage'
  | 'forwarded'
  | 'needs_revision'
  | 'approved'
  | 'rejected'
  | 'closed';

export type DocketPriority = 'normal' | 'urgent' | 'executive';

export type ActionType = 
  | 'CREATED'
  | 'FORWARDED'
  | 'ENDORSED'
  | 'REVISED'
  | 'REVISION_REQUESTED'
  | 'APPROVED'
  | 'REJECTED';

export interface DocketAttachment {
  name: string;
  url: string; // base64 data uri or http/https url
  type?: string; // mime type e.g. 'application/pdf', 'image/jpeg'
  size?: number | string;
  uploadedAt?: string;
}

export interface DocketTimelineEvent {
  id: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  actorRole: 'student' | 'teacher' | 'subadmin' | 'superadmin' | 'admin';
  actorDepartment?: string;
  action: ActionType;
  fromStage: string;
  toStage: string;
  remarks: string;
  attachments?: (string | DocketAttachment)[];
  createdAt: string; // ISO string for robust JSON handling
}

export interface CommunicationDocket {
  id: string;
  docketNumber: string; // e.g. ISS-DOC-2026-00412
  title: string;
  category: DocketCategory;
  priority: DocketPriority;
  description: string;
  
  // Originator Identity
  originatorUid: string;
  originatorEmail: string;
  originatorName: string;
  originatorRole: 'student' | 'teacher' | 'subadmin' | 'admin' | 'superadmin';
  originatorRollNo?: string;
  originatorProgram?: string;
  originatorPhone?: string;

  // Routing and Current Assignment
  departmentTarget: string; // e.g. 'Student Affairs', 'Accounts & Finance', 'General Operations'
  currentStage: string; // e.g. 'Department Triage', 'Super Admin Sanction', 'Approved / Resolved'
  currentAssigneeEmail?: string;
  forwardedBy?: string;
  endorsementNotes?: string;

  // State & Resolution
  status: DocketStatus;
  resolutionSummary?: string;
  rejectionReason?: string;
  attachments?: (string | DocketAttachment)[];

  // Full Transparent Audit History
  timeline: DocketTimelineEvent[];

  createdAt: any;
  updatedAt: any;
}
