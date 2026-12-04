import type { ApplicationKind } from './applicationTypes';

/**
 * Read-only compatibility projection for the legacy administrator dossier.
 * The student form payload remains untouched in applications/{id}.fields and
 * .documents; this mapper only supplies aliases expected by the old UI.
 */
export function mapNewApplicationForAdmin(record: any): any {
  const fields = record?.fields && typeof record.fields === 'object' ? record.fields : {};
  const docs = record?.documents && typeof record.documents === 'object' ? record.documents : {};
  const kind = record?.applicationKind as ApplicationKind;
  const value = (...keys: string[]) => {
    for (const key of keys) {
      const candidate = fields[key];
      if (candidate !== undefined && candidate !== null && candidate !== '') return candidate;
    }
    return '';
  };
  const documentMap: Record<string, string> = {};
  const provisionUploads = record?.provisionUploads && typeof record.provisionUploads === 'object' ? record.provisionUploads : {};
  Object.entries({ ...docs, ...provisionUploads }).forEach(([key, raw]) => {
    if (typeof raw === 'string') documentMap[key] = raw;
    else if (raw && typeof raw === 'object' && typeof (raw as any).url === 'string') documentMap[key] = (raw as any).url;
  });

  const fullName = String(value('fullName', 'studentName') || record?.applicantDisplayName || '');
  const fatherName = String(value('fatherName', 'guardianName'));
  const dob = String(value('dateOfBirth', 'dob'));
  const cnic = String(value('cnicBFormNumber', 'identityNumber', 'cnic'));
  const phone = String(value('mobileNumber', 'studentMobile', 'contactNumber', 'parentMobile', 'guardianContact', 'contactNumber'));
  const academicRecords = Array.isArray(fields.academicHistory) && fields.academicHistory.length
    ? fields.academicHistory.map((item: any) => ({
        exam: item?.examinationPassed || '',
        boardUniversity: item?.institutionName || '',
        rollNumber: item?.rollNumber || '',
        passingYear: item?.yearOfPassing || '',
        totalMarks: item?.totalMarks || '',
        obtainedMarks: item?.obtainedMarks || '',
        gradeDivision: item?.percentageOrGrade || '',
      }))
    : kind === 'cadet_college'
      ? [{
          exam: String(value('lastClassPassed')),
          boardUniversity: String(value('lastSchoolName')),
          rollNumber: '',
          passingYear: '',
          totalMarks: String(value('totalMarks')),
          obtainedMarks: String(value('obtainedMarks')),
          gradeDivision: String(value('percentage')),
        }]
      : kind === 'competitive_exam'
        ? [
            { exam: 'HSSC / F.Sc', boardUniversity: '', rollNumber: '', passingYear: String(value('hsscYearOfPassing')), totalMarks: String(value('hsscTotalMarks')), obtainedMarks: String(value('hsscObtainedMarks')), gradeDivision: String(value('hsscPercentage')) },
            { exam: 'Matric / SSC', boardUniversity: String(value('matricBoardName')), rollNumber: '', passingYear: '', totalMarks: String(value('matricTotalMarks')), obtainedMarks: String(value('matricObtainedMarks')), gradeDivision: '' },
          ].filter(item => item.totalMarks || item.obtainedMarks || item.boardUniversity || item.passingYear)
        : [];

  const program = kind === 'cadet_college'
    ? `${value('desiredEntryLevel') || 'Cadet College'} Cadet College Admission Test`
    : kind === 'regular_coaching'
      ? `Grade ${value('currentClass') || ''} Regular Coaching`.trim()
      : kind === 'competitive_exam'
        ? `${value('targetExam') || value('otherExam') || 'Competitive Exam'} Preparation`
        : kind === 'english_language'
          ? `${value('targetTest') || value('otherTest') || 'English Language'} Preparation`
          : 'Scholarship Application';

  const status = record?.status === 'submitted' || record?.status === 'under_review'
    ? 'verification_pending'
    : record?.status === 'documents_requested' ? 'provision' : record?.status || 'verification_pending';

  return {
    ...fields,
    id: record.id,
    _sourceCollection: 'applications',
    _applicationKind: kind,
    _newFormFields: fields,
    _newFormDocuments: documentMap,
    applicantUid: record.applicantUid || '',
    email: record.applicantEmail || fields.email || '',
    fullName,
    name: fullName,
    fatherName,
    motherName: String(value('motherName')),
    dob,
    gender: String(value('gender')),
    bloodGroup: String(value('bloodGroup')),
    preferredCadetColleges: Array.isArray(fields.preferredCadetColleges) ? fields.preferredCadetColleges : [],
    cnic,
    phone,
    nationality: String(value('nationality')),
    domicile: [value('domicileProvince'), value('domicileDistrict')].filter(Boolean).join(', ') || String(value('domicile')),
    permanentAddress: String(value('permanentAddress', 'residentialAddress', 'presentAddress', 'currentAddress', 'address')),
    currentAddress: String(value('currentAddress', 'residentialAddress', 'presentAddress')),
    address: String(value('presentAddress', 'residentialAddress', 'currentAddress', 'address')),
    previousSchool: String(value('lastSchoolName', 'schoolBoardName', 'currentInstitute', 'matricBoardName')),
    lastCurrentSchool: String(value('lastSchoolName', 'schoolBoardName', 'currentInstitute', 'matricBoardName')),
    lastClassPassed: String(value('lastClassPassed', 'currentClass', 'currentClassOrDegree', 'hsscResultStatus')),
    lastCurrentClass: String(value('lastClassPassed', 'currentClass', 'currentClassOrDegree', 'desiredEntryLevel')),
    obtainedMarks: value('obtainedMarks', 'hsscObtainedMarks', 'matricObtainedMarks'),
    totalMarks: value('totalMarks', 'hsscTotalMarks', 'matricTotalMarks'),
    lastExamPercentage: value('percentage', 'hsscPercentage', 'percentageOrGrade'),
    passingYear: String(value('hsscYearOfPassing') || academicRecords[0]?.passingYear || ''),
    boardUniversity: String(value('matricBoardName') || academicRecords[0]?.boardUniversity || ''),
    enrolledProgram: String(record?.title || program),
    course: String(record?.title || program),
    shiftPreference: String(value('preferredBatchTiming', 'preferredTime')),
    guardianName: String(value('guardianName', 'fatherName')),
    guardianCnic: String(value('guardianCnic', 'fatherCnic')),
    guardianPhone: String(value('guardianContact', 'parentMobile', 'mobileNumber', 'contactNumber')),
    guardianWhatsApp: String(value('guardianWhatsapp', 'whatsappNumber')),
    emergencyContactName: String(value('emergencyContactPersonName', 'emergencyContactName')),
    emergencyContactPhone: String(value('emergencyContactNumber', 'emergencyContactPhone', 'emergencyContactPhone')),
    fatherUnavailable: fields.fatherAlive === 'No' || fields.guardianDetailsApplicable === true,
    fatherContact: String(value('mobileNumber', 'guardianContact')),
    fatherWhatsApp: String(value('whatsappNumber')),
    landline: String(value('landlineNumber')),
    allergies: String(value('allergies')),
    medicalCondition: String(value('medicalConditions', 'physicalDisabilities')),
    hobbies: String(value('hobbies')),
    socialMediaAccounts: String(value('socialMediaAccounts')),
    englishProficiency: String(value('englishProficiency')),
    academicRecords,
    photoBase64: documentMap.profilePhoto || documentMap.profilePhotos || documentMap.applicantPhoto || documentMap.passportPhoto || documentMap.photo || '',
    applicantPhotoBase64: documentMap.profilePhoto || documentMap.profilePhotos || documentMap.applicantPhoto || documentMap.passportPhoto || documentMap.photo || '',
    dynamicDocuments: documentMap,
    _submittedAt: record?.submittedAt || record?.createdAt || record?.updatedAt,
    status,
    submittedAtStr: (record?.submittedAt?.toDate?.() || record?.createdAt?.toDate?.() || record?.updatedAt?.toDate?.())?.toLocaleDateString?.() || 'Recent',
    provisionRemarks: record?.provisionRemarks || record?.adminRemarks || '',
    provisionRequestedDocs: Array.isArray(record?.provisionRequestedDocs) ? record.provisionRequestedDocs.map((item: any) =>
      provisionUploads[item.id] ? { ...item, status: 'uploaded', fileUrl: documentMap[item.id] || provisionUploads[item.id] } : item
    ) : [],
    officeVisitDetails: record?.officeVisitDetails || null,
    officeVisitDate: record?.officeVisitDetails?.scheduledDate || '',
    rollNo: record?.rollNo || '',
    portalUnlocked: Boolean(record?.portalUnlocked),
  };
}
