import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle, Sparkles } from 'lucide-react';
import SectionHeading from './SectionHeading';
import { adminFetchFaqs, FaqItem, DEFAULT_FAQS } from '../services/adminService';

export default function FaqSection() {
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  useEffect(() => {
    adminFetchFaqs()
      .then(data => {
        if (data && data.length > 0) {
          setFaqs(data);
        }
      })
      .catch(err => console.error('Error loading FAQs:', err));
  }, []);

  const categories = ['All', 'Admissions', 'Faculty', 'Schedules', 'Platform'];

  const filteredFaqs = activeCategory === 'All' 
    ? faqs 
    : faqs.filter(item => item.category === activeCategory);

  return (
    <section className="py-24 bg-gradient-to-b from-slate-50 via-white to-slate-100 font-['Poppins',sans-serif]">
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <SectionHeading 
          title="Frequently Asked Questions" 
          subtitle="Everything You Need to Know About Our Programs & Procedures" 
        />

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-12">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveCategory(cat);
                setOpenIndex(null);
              }}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-blue-950 text-white shadow-lg shadow-blue-950/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <div className="space-y-4">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <motion.div
                key={faq.id || faq.question}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className={`border rounded-2xl transition-all overflow-hidden ${
                  isOpen 
                    ? 'border-blue-900/30 bg-white shadow-xl shadow-slate-200/50 ring-2 ring-blue-950/5' 
                    : 'border-slate-200 bg-white/80 hover:bg-white hover:border-slate-300 shadow-sm'
                }`}
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isOpen ? 'bg-amber-500 text-slate-950 shadow-md' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <HelpCircle className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-slate-900 text-sm sm:text-base pr-2">
                      {faq.question}
                    </span>
                  </div>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 bg-blue-950 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                    >
                      <div className="px-6 pb-6 pt-1 border-t border-slate-100 text-slate-600 text-xs sm:text-sm leading-relaxed">
                        <div className="flex items-start gap-2 pt-2">
                          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <p>{faq.answer}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
