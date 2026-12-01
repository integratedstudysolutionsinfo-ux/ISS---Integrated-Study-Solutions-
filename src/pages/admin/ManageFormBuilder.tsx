import React from 'react';
import { ShieldCheck, GraduationCap, BookOpen, Award } from 'lucide-react';

/**
 * The applicant application schemas are fixed and intentionally not editable
 * through a dynamic form builder. This prevents legacy field configurations
 * from merging into the three official application pathways.
 */
export default function ManageFormBuilder() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="rounded-3xl border border-blue-200 bg-blue-50 p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-blue-950 p-3 text-white"><ShieldCheck className="h-6 w-6" /></div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Official Application Forms</h1>
            <p className="mt-1 text-sm text-slate-600">The three applicant forms are fixed, independent workflows. Dynamic field merging is disabled.</p>
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <GraduationCap className="h-7 w-7 text-blue-900" />
          <h2 className="mt-3 font-bold text-slate-900">Cadet College Admission</h2>
          <p className="mt-2 text-sm text-slate-600">Dedicated detailed admission dossier, academic history, guardian details, declarations and required identity documents.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <BookOpen className="h-7 w-7 text-blue-900" />
          <h2 className="mt-3 font-bold text-slate-900">Regular Coaching Admission</h2>
          <p className="mt-2 text-sm text-slate-600">Separate short coaching application for Grades 1–12, entry-test preparation and language programmes. Passport photograph is the only required upload.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <Award className="h-7 w-7 text-amber-600" />
          <h2 className="mt-3 font-bold text-slate-900">Scholarship Application</h2>
          <p className="mt-2 text-sm text-slate-600">Independent merit and need-based scholarship application with academic, household and financial assessment.</p>
        </section>
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Schema protection:</strong> Form field changes must be made in the reviewed source code for the relevant official form. Legacy Firestore form configurations are not applied to applicant submissions.
      </div>
    </div>
  );
}
