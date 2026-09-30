import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import Faculty from './pages/Faculty';
import Results from './pages/Results';
import Gallery from './pages/Gallery';
import Admissions from './pages/Admissions';
import ApplyPage from './pages/ApplyPage';
import Contact from './pages/Contact';
import Announcements from './pages/Announcements';
import NotFound from './pages/NotFound';

// Phase 2A, 2B & 2C Portals & Auth
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';

// Student Portal
import StudentLayout from './components/StudentLayout';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentCourses from './pages/student/StudentCourses';
import StudentTests from './pages/student/StudentTests';
import TestPlayer from './pages/student/TestPlayer';
import StudentResults from './pages/student/StudentResults';
import TestReview from './pages/student/TestReview';
import StudentFees from './pages/student/StudentFees';
import StudentAnnouncements from './pages/student/StudentAnnouncements';
import StudentInquiries from './pages/student/StudentInquiries';
import StudentAttendance from './pages/student/StudentAttendance';

// Teacher Portal
import TeacherLayout from './components/TeacherLayout';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherTests from './pages/teacher/TeacherTests';
import TeacherResults from './pages/teacher/TeacherResults';
import TeacherAnnouncements from './pages/teacher/TeacherAnnouncements';
import TeacherInquiries from './pages/teacher/TeacherInquiries';
import TeacherAttendance from './pages/teacher/TeacherAttendance';

import ParentHall from './pages/ParentHall';

// Admin Portal
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminStudents from './pages/admin/AdminStudents';
import StudentForm from './pages/admin/StudentForm';
import ManageToppers from './pages/admin/ManageToppers';
import ManagePrograms from './pages/admin/ManagePrograms';
import ManageProgramCategories from './pages/admin/ManageProgramCategories';
import AdminAdmissions from './pages/admin/AdminAdmissions';
import AdminFaculty from './pages/admin/AdminFaculty';
import FacultyForm from './pages/admin/FacultyForm';
import AdminCourses from './pages/admin/AdminCourses';
import AdminFees from './pages/admin/AdminFees';
import AdminTests from './pages/admin/AdminTests';
import AdminAnnouncements from './pages/admin/AdminAnnouncements';
import AdminGallery from './pages/admin/AdminGallery';
import AdminFaq from './pages/admin/AdminFaq';
import AdminInquiries from './pages/admin/AdminInquiries';
import AdminSettings from './pages/admin/AdminSettings';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminParentMeetings from './pages/admin/AdminParentMeetings';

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
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Login Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Teacher Portal Routes (Protected with TeacherLayout & allowedRoles={['teacher']}) */}
          <Route path="/teacher" element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <TeacherLayout />
            </ProtectedRoute>
          }>
            <Route index element={<TeacherDashboard />} />
            <Route path="attendance" element={<TeacherAttendance />} />
            <Route path="tests" element={<TeacherTests />} />
            <Route path="tests/preview/:testId" element={<TestPlayer isPreviewMode={true} returnUrl="/teacher/tests" />} />
            <Route path="results" element={<TeacherResults />} />
            <Route path="announcements" element={<TeacherAnnouncements />} />
            <Route path="inquiries" element={<TeacherInquiries />} />
          </Route>

          {/* Admin Portal Routes (Protected with AdminLayout & allowedRoles={['admin']}) */}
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
            <Route path="tests/preview/:testId" element={<TestPlayer isPreviewMode={true} returnUrl="/admin/tests" />} />
            <Route path="announcements" element={<AdminAnnouncements />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="faqs" element={<AdminFaq />} />
            <Route path="inquiries" element={<AdminInquiries />} />
            <Route path="parent-meetings" element={<AdminParentMeetings />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>

          {/* Student Portal Routes (Protected with StudentLayout & allowedRoles={['student']}) */}
          <Route path="/student" element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }>
            <Route index element={<StudentDashboard />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="courses" element={<StudentCourses />} />
            <Route path="tests" element={<StudentTests />} />
            <Route path="tests/:testId" element={<TestPlayer />} />
            <Route path="results" element={<StudentResults />} />
            <Route path="results/:submissionId" element={<TestReview />} />
            <Route path="fees" element={<StudentFees />} />
            <Route path="announcements" element={<StudentAnnouncements />} />
            <Route path="inquiries" element={<StudentInquiries />} />
          </Route>

          {/* Public Website Routes */}
          <Route path="/*" element={
            <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-slate-900 font-['Poppins',sans-serif]">
              <Navbar />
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
                  <Route path="/apply" element={<ApplyPage />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/announcements" element={<Announcements />} />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
