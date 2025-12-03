import React, { useState } from 'react';
import { Search, BookOpen, AlertCircle, FileText, ChevronDown, ChevronUp, Zap, MessageCircle } from 'lucide-react';

const HelpCenter: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      question: "How does the credit limit system work?",
      answer: "When you set a credit limit for a customer (e.g., $10,000), the system continuously tracks their outstanding balance. If a new order would push their balance over this limit, the system flags the account as 'Over Limit'. You can still choose to process the order, but you will see a warning."
    },
    {
      question: "What triggers an 'Overdue' alert?",
      answer: "An account is marked Overdue based on the credit terms (7 or 14 days). The system uses a FIFO (First-In, First-Out) method. If an invoice remains unpaid after its specific due date has passed, the account status changes to Overdue, and visual indicators appear on the dashboard and customer list."
    },
    {
      question: "How do I correct a mistake in a transaction?",
      answer: "Navigate to the Customer Detail page, find the transaction in the history list. Currently, transactions are immutable for audit purposes. To correct a mistake, please enter a rectifying transaction (e.g., a negative invoice for a credit note) or contact your system administrator to enable edit mode."
    },
    {
      question: "Can I export data for my accounting software?",
      answer: "Yes. On the Dashboard, you can download a 'Monthly Report' in CSV format. Additionally, on each Customer Detail page, you can download a full Statement of Account as a CSV or PDF file."
    }
  ];

  const filteredFaqs = faqs.filter(f => 
    f.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
    f.answer.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Hero Search Section */}
      <div className="bg-slate-900 rounded-3xl p-10 text-center relative overflow-hidden shadow-xl">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-primary-900 to-indigo-900 opacity-50"></div>
          <div className="relative z-10 max-w-2xl mx-auto">
              <h1 className="text-3xl font-bold text-white mb-4">How can we help you today?</h1>
              <p className="text-slate-300 mb-8 font-medium">Search for guides, troubleshooting tips, and articles.</p>
              
              <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    type="text" 
                    placeholder="Ask a question..." 
                    className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white text-slate-800 focus:ring-4 focus:ring-primary-500/30 outline-none text-base font-medium shadow-lg"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                  />
              </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content: Guides & FAQ */}
          <div className="lg:col-span-2 space-y-8">
              
              {/* Quick Guides Grid */}
              <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                      <Zap className="w-5 h-5 text-amber-500" /> Quick Start Guides
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm hover:border-primary-200 dark:hover:border-primary-700 transition-colors cursor-pointer group">
                          <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400 mb-3 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                              <BookOpen className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">Adding New Customers</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Learn how to set up a new client profile with correct credit terms.</p>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm hover:border-primary-200 dark:hover:border-primary-700 transition-colors cursor-pointer group">
                          <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400 mb-3 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                              <FileText className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">Generating Reports</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">How to extract monthly sales data and customer statements.</p>
                      </div>
                      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm hover:border-primary-200 dark:hover:border-primary-700 transition-colors cursor-pointer group">
                          <div className="w-10 h-10 bg-primary-50 dark:bg-primary-900/30 rounded-lg flex items-center justify-center text-primary-600 dark:text-primary-400 mb-3 group-hover:bg-primary-600 group-hover:text-white transition-colors">
                              <AlertCircle className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1">Handling Overdue Accounts</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">Best practices for managing clients who have exceeded limits.</p>
                      </div>
                  </div>
              </div>

              {/* FAQ Accordion */}
              <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4">Frequently Asked Questions</h3>
                  <div className="space-y-3">
                      {filteredFaqs.map((faq, index) => (
                          <div key={index} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
                              <button 
                                onClick={() => setOpenFaq(openFaq === index ? null : index)}
                                className="w-full flex items-center justify-between p-4 text-left font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-sm"
                              >
                                  {faq.question}
                                  {openFaq === index ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                              </button>
                              {openFaq === index && (
                                  <div className="px-4 pb-4 pt-0 text-sm text-slate-500 dark:text-slate-400 leading-relaxed bg-slate-50/50 dark:bg-slate-700/20">
                                      {faq.answer}
                                  </div>
                              )}
                          </div>
                      ))}
                      {filteredFaqs.length === 0 && (
                          <div className="text-center py-8 text-slate-400 italic">No matching results found.</div>
                      )}
                  </div>
              </div>
          </div>

          {/* Right Sidebar: Contact & Status */}
          <div className="space-y-6">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-4">Need Human Help?</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Our support team is available Mon-Fri, 9am - 5pm EST.</p>
                  
                  <button className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-700 text-white py-3 rounded-xl font-bold text-sm hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors shadow-lg shadow-slate-200 dark:shadow-none">
                      <MessageCircle className="w-4 h-4" /> Contact Support
                  </button>
                  <div className="mt-4 text-center">
                      <a href="mailto:support@flawless.app" className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:text-primary-700">support@flawless.app</a>
                  </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-900/50">
                  <div className="flex items-center gap-3 mb-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">System Status</span>
                  </div>
                  <h4 className="font-bold text-emerald-900 dark:text-emerald-300">All Systems Operational</h4>
                  <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-2">
                      Database: Online<br/>
                      AI Services: Online<br/>
                      Reporting Engine: Online
                  </p>
              </div>
          </div>

      </div>
    </div>
  );
};

export default HelpCenter;