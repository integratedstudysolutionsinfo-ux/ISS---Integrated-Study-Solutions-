import { useEffect, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import NewsTicker from './components/NewsTicker';
import Footer from './components/Footer';
import LoadingScreen from './components/LoadingScreen';
import ErrorBoundary from './components/ErrorBoundary';
import { lazyWithRetry as lazy } from './utils/lazyWithRetry';

// Lazy loaded public page components
const Home = lazy(() => import('./pages/Home'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const Faculty = lazy(() => import('./pages/Faculty'));
const Results = lazy(() => import('./pages/Results'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Admissions = lazy(() => import('./pages/Admissions'));
const ApplyPage = lazy(() => import('./pages/ApplyPage'));
const Contact = lazy(() => import('./pages/Contact'));
const Announcements = lazy(() => import('./pages/Announcements'));
const PrestigeWall = lazy(() => import('./pages/PrestigeWall'));
const PartnerInstitutions = lazy(() => import('./pages/PartnerInstitutions'));
const BlogList = lazy(() => import('./pages/BlogList'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const StudentOfMonthPage = lazy(() => import('./pages/StudentOfMonthPage'));
const ScholarshipPage = lazy(() => import('./pages/ScholarshipPage'));
const ProspectusPage = lazy(() => import('./pages/ProspectusPage'));
const VerifyPage = lazy(() => import('./pages/VerifyPage'));
const VerifyCertificate = lazy(() => import('./pages/public/VerifyCertificate'));
const NewsletterPage = lazy(() => import('./pages/public/NewsletterPage'));
const ScholarshipTestsPage = lazy(() => import('./pages/public/ScholarshipTestsPage'));
const ScholarshipTestRunner = lazy(() => import('./pages/public/ScholarshipTestRunner'));
const ScholarshipResultsPage = lazy(() => import('./pages/public/ScholarshipResultsPage'));
const ScholarshipRollNumbersPage = lazy(() => import('./pages/public/ScholarshipRollNumbersPage'));
const ExamRollNumbersPage = lazy(() => import('./pages/public/ExamRollNumbersPage'));
const AcademicCalendarPage = lazy(() => import('./pages/public/AcademicCalendarPage'));
const EventsPage = lazy(() => import('./pages/public/EventsPage'));
const ScienceResearchWorkbench = lazy(() => import('./components/science/ScienceResearchWorkbench'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Portals & Auth
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ApplicantDashboard = lazy(() => import('./pages/applicant/ApplicantDashboard'));

// Student Portal Pages
const StudentLayout = lazy(() => import('./components/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentCourses = lazy(() => import('./pages/student/StudentCourses'));
const StudentTests = lazy(() => import('./pages/student/StudentTests'));
const StudentPaperExams = lazy(() => import('./pages/student/StudentPaperExams'));
const StudentPaperExamRunner = lazy(() => import('./pages/student/StudentPaperExamRunner'));
const StudentPrintedAnswerSheet = lazy(() => import('./pages/student/StudentPrintedAnswerSheet'));
const StudentExamAdmitCards = lazy(() => import('./pages/student/StudentExamAdmitCards'));
const TestPlayer = lazy(() => import('./pages/student/TestPlayer'));
const StudentResults = lazy(() => import('./pages/student/StudentResults'));
const TestReview = lazy(() => import('./pages/student/TestReview'));
const StudentFees = lazy(() => import('./pages/student/StudentFees'));
const StudentAnnouncements = lazy(() => import('./pages/student/StudentAnnouncements'));
const StudentInquiries = lazy(() => import('./pages/student/StudentInquiries'));
const StudentAttendance = lazy(() => import('./pages/student/StudentAttendance'));

// Teacher Portal Pages
const TeacherLayout = lazy(() => import('./components/TeacherLayout'));
const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard'));
const TeacherTests = lazy(() => import('./pages/teacher/TeacherTests'));
const AdminPaperExams = lazy(() => import('./pages/admin/AdminPaperExams'));
const PaperMarkingWorkspace = lazy(() => import('./pages/shared/PaperMarkingWorkspace'));
const TeacherResults = lazy(() => import('./pages/teacher/TeacherResults'));
const TeacherAnnouncements = lazy(() => import('./pages/teacher/TeacherAnnouncements'));
const TeacherInquiries = lazy(() => import('./pages/teacher/TeacherInquiries'));
const TeacherAttendance = lazy(() => import('./pages/teacher/TeacherAttendance'));

const ParentHall = lazy(() => import('./pages/ParentHall'));

// Admin Portal Pages
const AdminLayout = lazy(() => import('./components/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'));
const StudentForm = lazy(() => import('./pages/admin/StudentForm'));
const ManageToppers = lazy(() => import('./pages/admin/ManageToppers'));
const ManagePrograms = lazy(() => import('./pages/admin/ManagePrograms'));
const ManageProgramCategories = lazy(() => import('./pages/admin/ManageProgramCategories'));
const AdminFaculty = lazy(() => import('./pages/admin/AdminFaculty'));
const FacultyForm = lazy(() => import('./pages/admin/FacultyForm'));
const AdminCourses = lazy(() => import('./pages/admin/AdminCourses'));
const AdminFees = lazy(() => import('./pages/admin/AdminFees'));
const AdminTests = lazy(() => import('./pages/admin/AdminTests'));
const AdminAnnouncements = lazy(() => import('./pages/admin/AdminAnnouncements'));
const AdminGallery = lazy(() => import('./pages/admin/AdminGallery'));
const AdminAdmissions = lazy(() => import('./pages/admin/AdminAdmissions'));
const AdminFaq = lazy(() => import('./pages/admin/AdminFaq'));
const AdminInquiries = lazy(() => import('./pages/admin/AdminInquiries'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminAttendance = lazy(() => import('./pages/admin/AdminAttendance'));
const AdminParentMeetings = lazy(() => import('./pages/admin/AdminParentMeetings'));
const ManagePrestigeWall = lazy(() => import('./pages/admin/ManagePrestigeWall'));
const PrestigeWallForm = lazy(() => import('./pages/admin/PrestigeWallForm'));
const ManagePartners = lazy(() => import('./pages/admin/ManagePartners'));
const PartnerForm = lazy(() => import('./pages/admin/PartnerForm'));
const ManageBlog = lazy(() => import('./pages/admin/ManageBlog'));
const BlogPostForm = lazy(() => import('./pages/admin/BlogPostForm'));
const ManageBlogCategories = lazy(() => import('./pages/admin/ManageBlogCategories'));
const ManageStudentOfMonth = lazy(() => import('./pages/admin/ManageStudentOfMonth'));
const ManageScholarships = lazy(() => import('./pages/admin/ManageScholarships'));
const ManageProspectus = lazy(() => import('./pages/admin/ManageProspectus'));
const ManageIdCards = lazy(() => import('./pages/admin/ManageIdCards'));
const ManageCertificates = lazy(() => import('./pages/admin/ManageCertificates'));
const ManageNewsletter = lazy(() => import('./pages/admin/ManageNewsletter'));
const ManageScholarshipResults = lazy(() => import('./pages/admin/ManageScholarshipResults'));
const ManageScholarshipRegistrations = lazy(() => import('./pages/admin/ManageScholarshipRegistrations'));
const ManageExamAdmitCards = lazy(() => import('./pages/admin/ManageExamAdmitCards'));
const ManageCalendarEvents = lazy(() => import('./pages/admin/ManageCalendarEvents'));
const ManageEventsAndPasses = lazy(() => import('./pages/admin/ManageEventsAndPasses'));
const ManageNewsTicker = lazy(() => import('./pages/admin/ManageNewsTicker'));
const ManageAdminAccounts = lazy(() => import('./pages/admin/ManageAdminAccounts'));
const ChangePasswordPage = lazy(() => import('./pages/admin/ChangePasswordPage'));
const AdminVerifyPage = lazy(() => import('./pages/admin/AdminVerifyPage'));
const ManageCommunicationDockets = lazy(() => import('./pages/admin/ManageCommunicationDockets'));
const ManageFormBuilder = lazy(() => import('./pages/admin/ManageFormBuilder'));
const StudentDockets = lazy(() => import('./pages/student/StudentDockets'));
const TeacherDockets = lazy(() => import('./pages/teacher/TeacherDockets'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ScrollToTop />
        <ErrorBoundary>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
            {/* Login & Signup Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/register" element={<SignupPage />} />

            {/* Teacher Portal Routes */}
            <Route path="/teacher" element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <TeacherLayout />
              </ProtectedRoute>
            }>
              <Route index element={<TeacherDashboard />} />
              <Route path="attendance" element={<TeacherAttendance />} />
              <Route path="tests" element={<TeacherTests />} />
              <Route path="paper-exams" element={<AdminPaperExams />} />
              <Route path="paper-exams/:examId/marking" element={<PaperMarkingWorkspace />} />
              <Route path="tests/preview/:testId" element={<TestPlayer isPreviewMode={true} returnUrl="/teacher/tests" />} />
              <Route path="results" element={<TeacherResults />} />
              <Route path="announcements" element={<TeacherAnnouncements />} />
              <Route path="dockets" element={<TeacherDockets />} />
              <Route path="inquiries" element={<TeacherInquiries />} />
            </Route>

            {/* Admin Portal Routes */}
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route index element={<AdminDashboard />} />
              <Route path="attendance" element={<AdminAttendance />} />
              <Route path="students" element={<AdminStudents />} />
              <Route path="students/add" element={<StudentForm />} />
              <Route path="students/edit/:id" element={<StudentForm />} />
              <Route path="programs" element={<ManagePrograms />} />
              <Route path="program-categories" element={<ManageProgramCategories />} />
              <Route path="toppers" element={<ManageToppers />} />
              <Route path="admissions" element={<AdminAdmissions />} />
              <Route path="faculty" element={<AdminFaculty />} />
              <Route path="faculty/add" element={<FacultyForm />} />
              <Route path="faculty/edit/:id" element={<FacultyForm />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="fees" element={<AdminFees />} />
              <Route path="tests" element={<AdminTests />} />
              <Route path="paper-exams" element={<AdminPaperExams />} />
              <Route path="paper-exams/:examId/marking" element={<PaperMarkingWorkspace />} />
              <Route path="tests/preview/:testId" element={<TestPlayer isPreviewMode={true} returnUrl="/admin/tests" />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="news-ticker" element={<ManageNewsTicker />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="faqs" element={<AdminFaq />} />
              <Route path="inquiries" element={<AdminInquiries />} />
              <Route path="dockets" element={<ManageCommunicationDockets />} />
              <Route path="parent-meetings" element={<AdminParentMeetings />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="prestige-wall" element={<ManagePrestigeWall />} />
              <Route path="prestige-wall/new" element={<PrestigeWallForm />} />
              <Route path="prestige-wall/edit/:id" element={<PrestigeWallForm />} />
              <Route path="partners" element={<ManagePartners />} />
              <Route path="partners/new" element={<PartnerForm />} />
              <Route path="partners/edit/:id" element={<PartnerForm />} />
              <Route path="blog" element={<ManageBlog />} />
              <Route path="blog/create" element={<BlogPostForm />} />
              <Route path="blog/edit/:id" element={<BlogPostForm />} />
              <Route path="blog/categories" element={<ManageBlogCategories />} />
              <Route path="student-of-the-month" element={<ManageStudentOfMonth />} />
              <Route path="scholarships" element={<ManageScholarships />} />
              <Route path="prospectus" element={<ManageProspectus />} />
              <Route path="id-cards" element={<ManageIdCards />} />
              <Route path="certificates" element={<ManageCertificates />} />
              <Route path="forms" element={<ManageFormBuilder />} />
              <Route path="newsletter" element={<ManageNewsletter />} />
              <Route path="scholarship-results" element={<ManageScholarshipResults />} />
              <Route path="scholarship-registrations" element={<ManageScholarshipRegistrations />} />
              <Route path="exam-admit-cards" element={<ManageExamAdmitCards />} />
              <Route path="calendar-events" element={<ManageCalendarEvents />} />
              <Route path="events-passes" element={<ManageEventsAndPasses />} />
              <Route path="verify" element={<AdminVerifyPage />} />
              <Route path="manage-admins" element={<ManageAdminAccounts />} />
              <Route path="change-password" element={<ChangePasswordPage />} />
            </Route>

            {/* Applicant Portal Route */}
            <Route path="/applicant" element={
              <ProtectedRoute allowedRoles={['applicant', 'student']}>
                <ApplicantDashboard />
              </ProtectedRoute>
            } />

            {/* Student Portal Routes */}
            <Route path="/student" element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentLayout />
              </ProtectedRoute>
            }>
              <Route index element={<StudentDashboard />} />
              <Route path="attendance" element={<StudentAttendance />} />
              <Route path="courses" element={<StudentCourses />} />
              <Route path="tests" element={<StudentTests />} />
              <Route path="paper-exams" element={<StudentPaperExams />} />
              <Route path="paper-exams/:examId/attempt" element={<StudentPaperExamRunner />} />
              <Route path="paper-exams/:examId/printed-submit" element={<StudentPrintedAnswerSheet />} />
              <Route path="exam-slips" element={<StudentExamAdmitCards />} />
              <Route path="tests/:testId" element={<TestPlayer />} />
              <Route path="results" element={<StudentResults />} />
              <Route path="results/:submissionId" element={<TestReview />} />
              <Route path="fees" element={<StudentFees />} />
              <Route path="announcements" element={<StudentAnnouncements />} />
              <Route path="dockets" element={<StudentDockets />} />
              <Route path="inquiries" element={<StudentInquiries />} />
            </Route>

            {/* Public Website Routes */}
            <Route path="/*" element={
              <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-slate-900 font-['Poppins',sans-serif]">
                <Navbar />
                <NewsTicker />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<AboutUs />} />
                    <Route path="/courses" element={<Courses />} />
                    <Route path="/courses/:slug" element={<CourseDetail />} />
                    <Route path="/faculty" element={<Faculty />} />
                    <Route path="/results" element={<Results />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/admissions" element={<Admissions />} />
                    <Route path="/parent-hall" element={<ParentHall />} />
                    <Route path="/prestige-wall" element={<PrestigeWall />} />
                    <Route path="/partners" element={<PartnerInstitutions />} />
                    <Route path="/blog" element={<BlogList />} />
                    <Route path="/blog/:slug" element={<BlogPost />} />
                    <Route path="/student-of-the-month" element={<StudentOfMonthPage />} />
                    <Route path="/scholarships" element={<ScholarshipPage />} />
                    <Route path="/prospectus" element={<ProspectusPage />} />
                    <Route path="/verify/:id" element={<VerifyPage />} />
                    <Route path="/verify" element={<VerifyPage />} />
                    <Route path="/programs" element={<Courses />} />
                    <Route path="/apply" element={<ApplyPage />} />
                    <Route path="/admission-form" element={<ApplyPage />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/announcements" element={<Announcements />} />
                    <Route path="/newsletter" element={<NewsletterPage />} />
                    <Route path="/scholarship-tests" element={<ScholarshipTestsPage />} />
                    <Route path="/scholarship-test-runner/:testId" element={<ScholarshipTestRunner />} />
                    <Route path="/scholarship-roll-numbers" element={<ScholarshipRollNumbersPage />} />
                    <Route path="/scholarship-results" element={<ScholarshipResultsPage />} />
                    <Route path="/exam-slips" element={<ExamRollNumbersPage />} />
                    <Route path="/exam-roll-numbers" element={<ExamRollNumbersPage />} />
                    <Route path="/academic-calendar" element={<AcademicCalendarPage />} />
                    <Route path="/events" element={<EventsPage />} />
                    <Route path="/research-workbench" element={<ScienceResearchWorkbench />} />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </main>
                <Footer />
              </div>
            } />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  </AuthProvider>
);
}
