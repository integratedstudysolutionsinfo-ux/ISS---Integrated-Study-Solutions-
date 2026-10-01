import React, { useEffect, useState } from 'react';
import { fetchPartnerInstitutions, PartnerInstitution } from '../services/networkService';
import { Handshake, ExternalLink, ShieldCheck, Building2, CheckCircle2, Award, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PartnerInstitutions() {
  const [partners, setPartners] = useState<PartnerInstitution[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPartners() {
      try {
        const data = await fetchPartnerInstitutions();
        setPartners(data);
      } catch (err) {
        console.error("Error loading partner institutions:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPartners();
  }, []);

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'Regulatory Body':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Clinical Training Partner':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Curriculum Collaborator':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Academic Affiliation':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-['Poppins',sans-serif] pb-24">
      
      {/* Hero Section */}
      <section className="bg-blue-950 text-white py-20 px-4 sm:px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-900/80 border border-blue-800 text-sky-300 text-xs font-bold uppercase tracking-wider">
            <Handshake className="w-4 h-4 text-sky-400" />
            <span>Official Collaborations</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Our Partner Institutions
          </h1>

          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            Organizations and bodies we collaborate with formally to elevate our students' academic pathways, clinical observations, and curriculum standards.
          </p>
        </div>
      </section>

      {/* Main Partners Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm animate-pulse space-y-4">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl" />
                <div className="w-1/2 h-5 bg-slate-100 rounded-md" />
                <div className="w-full h-12 bg-slate-100 rounded-md" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {partners.map(partner => (
              <div 
                key={partner.id || partner.partnerName}
                className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  
                  {/* Top Bar: Logo + Type Badge */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-18 h-18 rounded-2xl bg-slate-50 border border-slate-100 p-3 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                      {partner.partnerLogoBase64 ? (
                        <img 
                          src={partner.partnerLogoBase64} 
                          alt={partner.partnerName} 
                          className="max-h-full max-w-full object-contain" 
                        />
                      ) : (
                        <Building2 className="w-8 h-8 text-blue-900" />
                      )}
                    </div>

                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getTypeBadgeClass(partner.partnershipType)}`}>
                      {partner.partnershipType}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-950 transition-colors">
                      {partner.partnerName}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {partner.description}
                    </p>
                  </div>
                </div>

                {/* Footer Action: Official Web Link */}
                <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Verified Collaboration
                  </span>

                  {partner.websiteUrl && (
                    <a 
                      href={partner.websiteUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 transition-colors"
                    >
                      <span>Official Website</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}

      </section>

      {/* Collaborative Assurance Section */}
      <section className="max-w-4xl mx-auto px-4 mt-20 text-center space-y-4">
        <div className="bg-blue-50 border border-blue-200/80 rounded-3xl p-8 sm:p-10 space-y-4">
          <h2 className="text-xl font-bold text-blue-950">Partnership Inquiries &amp; Academic Affiliations</h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            Integrated Study Solutions welcomes formal partnerships with accredited hospitals, universities, and international testing agencies.
          </p>
          <div className="pt-2">
            <Link 
              to="/contact" 
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
            >
              <span>Contact Academic Registry</span>
              <ChevronRight className="w-4 h-4 text-sky-400" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
