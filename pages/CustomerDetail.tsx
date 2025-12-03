import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { ArrowLeft, AlertTriangle, Plus, Mail, Brain, FileText, CheckCircle, Package, ArrowRight, Truck, FileDown, Trophy, Clock, AlertCircle, Ban } from 'lucide-react';
import TransactionModal from '../components/TransactionModal';
import { generateEmailDraft, analyzeRisk } from '../services/geminiService';
import { XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Transaction } from '../types';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface CustomerDetailProps {
  customerId: string;
  onBack: () => void;
}

const CustomerDetail: React.FC<CustomerDetailProps> = ({ customerId, onBack }) => {
  const { customers, transactions, addTransaction, updateTransaction, getCustomerSummary, updateCustomer } = useStore();
  const customer = customers.find(c => c.id === customerId);
  const [isTxModalOpen, setTxModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | undefined>(undefined);
  const [openAsFinalize, setOpenAsFinalize] = useState(false);
  
  // AI State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiContent, setAiContent] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<'EMAIL' | 'RISK' | null>(null);

  if (!customer) return <div>Customer not found</div>;

  const summary = getCustomerSummary(customerId);
  const customerTx = transactions
    .filter(t => t.customerId === customerId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Chart Data (Balance over time)
  const chartData = [...customerTx]
    .filter(t => t.status === 'COMPLETED')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(t => ({ date: t.date, balance: t.runningBalanceSnapshot }));

  // RANKING CALCULATIONS
  const allCustomerStats = customers.map(c => {
    // Calculate volume
    const vol = transactions
      .filter(t => t.customerId === c.id && t.type === 'INVOICE' && t.status === 'COMPLETED')
      .reduce((sum, t) => sum + (t.quantity || 0), 0);
    
    // Calculate balance
    const cSummary = getCustomerSummary(c.id);
    
    return { id: c.id, volume: vol, balance: cSummary.balance };
  });

  const sortedByVolume = [...allCustomerStats].sort((a, b) => b.volume - a.volume);
  const volumeRank = sortedByVolume.findIndex(s => s.id === customerId) + 1;

  const sortedByBalance = [...allCustomerStats].sort((a, b) => b.balance - a.balance);
  const balanceRank = sortedByBalance.findIndex(s => s.id === customerId) + 1;
  const totalCustomers = customers.length;

  // OVERDUE CALCULATION (FIFO)
  // We calculate which specific invoice is unpaid to flag it visually
  const overdueMap = useMemo(() => {
    const map = new Map<string, boolean>();
    const now = new Date();
    
    // 1. Get all completed transactions sorted Oldest to Newest
    const sortedForCalc = [...customerTx]
      .filter(t => t.status === 'COMPLETED')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // 2. Sum up all payments
    let availablePayment = sortedForCalc
      .filter(t => t.type === 'PAYMENT')
      .reduce((sum, t) => sum + t.totalValue, 0);

    // 3. Apply payments to invoices in order
    sortedForCalc.forEach(tx => {
      if (tx.type === 'INVOICE') {
        let remainingAmount = tx.totalValue;

        if (availablePayment >= remainingAmount) {
          availablePayment -= remainingAmount;
          remainingAmount = 0; // Fully Paid
        } else {
          remainingAmount -= availablePayment;
          availablePayment = 0; // Payments exhausted
        }

        // If invoice is not fully paid
        if (remainingAmount > 0.01) { // tolerance for float errors
          const dueDate = new Date(tx.date);
          dueDate.setDate(dueDate.getDate() + customer.creditTerm);
          
          // Check if due date has passed
          if (now > dueDate) {
            map.set(tx.id, true);
          }
        }
      }
    });

    return map;
  }, [customerTx, customer.creditTerm]);


  const handleAiAction = async (mode: 'EMAIL' | 'RISK') => {
    setAiMode(mode);
    setAiLoading(true);
    setAiContent(null);
    
    // Scroll to AI section if needed
    const element = document.getElementById('ai-assistant');
    if(element) element.scrollIntoView({ behavior: 'smooth' });
    
    let result = '';
    if (mode === 'EMAIL') {
      result = await generateEmailDraft(customer, summary.overdueAmount, 10); // Simulated days
    } else {
      result = await analyzeRisk(customer, customerTx);
    }
    
    setAiContent(result);
    setAiLoading(false);
  };

  const handleFinalizeOrder = (tx: Transaction) => {
      setSelectedTx(tx);
      setOpenAsFinalize(true);
      setTxModalOpen(true);
  };

  const handleNewTransaction = () => {
      setSelectedTx(undefined);
      setOpenAsFinalize(false);
      setTxModalOpen(true);
  };

  const handleDownloadCSV = () => {
    // Sort chronologically for statement
    const sortedTx = [...customerTx].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const headers = [
      'Date', 
      'Transaction Type', 
      'Reference / Invoice #', 
      'Delivery Note', 
      'Details', 
      'Qty Ordered (L)', 
      'Qty Delivered (L)', 
      'Price per Litre', 
      'Debit (Invoice Amount)', 
      'Credit (Payment Amount)', 
      'Running Balance'
    ];

    const rows = sortedTx.map(tx => {
      const debit = tx.type === 'INVOICE' ? tx.totalValue.toFixed(2) : '';
      const credit = tx.type === 'PAYMENT' ? tx.totalValue.toFixed(2) : '';
      
      // Determine Reference
      let ref = '';
      if (tx.type === 'INVOICE') {
          ref = tx.invoiceNumber || 'PENDING';
      } else if (tx.type === 'PAYMENT') {
          ref = tx.reference || 'PAYMENT';
      }
      
      const escape = (str: string | undefined) => `"${(str || '').replace(/"/g, '""')}"`;

      return [
        tx.date,
        tx.type,
        escape(ref),
        escape(tx.deliveryNote),
        escape(tx.details),
        tx.quantityOrdered || 0,
        tx.quantity || 0,
        tx.pricePerLitre || '',
        debit,
        credit,
        tx.runningBalanceSnapshot.toFixed(2)
      ].join(',');
    });

    // Add BOM for Excel UTF-8 compatibility
    const csvContent = "\uFEFF" + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `${customer.name.replace(/\s+/g, '_')}_Statement.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    const sortedTx = [...customerTx].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Header
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42); // Slate 900
    doc.text("Flawless - Statement", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // Slate 500
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 26);

    // Customer Info Box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 35, 90, 30, 3, 3, 'FD');
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(customer.name, 20, 45);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(customer.email, 20, 52);
    doc.text(`Credit Terms: ${customer.creditTerm} Days`, 20, 58);

    // Summary Box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(120, 35, 76, 30, 3, 3, 'FD');

    doc.setFontSize(9);
    doc.text("Total Outstanding Balance", 126, 45);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(summary.balance > 0 ? 0 : 15, 23, 42);
    doc.text(`$${summary.balance.toLocaleString()}`, 126, 55);
    
    // Status Badge Text
    doc.setFontSize(10);
    if(summary.isOverdue) {
        doc.setTextColor(220, 38, 38);
        doc.text("OVERDUE", 126, 62);
    } else {
        doc.setTextColor(22, 163, 74);
        doc.text("CURRENT", 126, 62);
    }

    // Table
    const tableData = sortedTx.map(tx => {
        let ref = '-';
        if (tx.type === 'INVOICE') ref = tx.invoiceNumber || 'PENDING';
        if (tx.type === 'PAYMENT') ref = tx.reference || 'PAYMENT';
        
        return [
            tx.date,
            ref,
            tx.details,
            tx.quantity ? `${tx.quantity}L` : '-',
            tx.type === 'INVOICE' && tx.pricePerLitre ? `$${tx.pricePerLitre.toFixed(3)}` : '-',
            tx.type === 'INVOICE' ? `$${tx.totalValue.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-',
            tx.type === 'PAYMENT' ? `$${tx.totalValue.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-',
            `$${tx.runningBalanceSnapshot.toLocaleString(undefined, {minimumFractionDigits: 2})}`
        ];
    });

    autoTable(doc, {
        head: [['Date', 'Ref', 'Details', 'Qty', 'Price', 'Debit', 'Credit', 'Balance']],
        body: tableData,
        startY: 80,
        theme: 'plain',
        headStyles: { 
            fillColor: [241, 245, 249], 
            textColor: [71, 85, 105],
            fontStyle: 'bold',
            fontSize: 8,
            halign: 'left'
        },
        styles: { 
            fontSize: 8,
            cellPadding: 4,
            textColor: [51, 65, 85],
            lineColor: [226, 232, 240],
            lineWidth: 0.1
        },
        columnStyles: {
            0: { cellWidth: 20 },
            1: { cellWidth: 25 },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 15, halign: 'right' },
            4: { cellWidth: 15, halign: 'right' },
            5: { cellWidth: 22, halign: 'right' },
            6: { cellWidth: 22, halign: 'right' },
            7: { cellWidth: 25, halign: 'right', fontStyle: 'bold' }
        }
    });

    doc.save(`${customer.name.replace(/\s+/g, '_')}_Statement.pdf`);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <button onClick={onBack} className="flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors font-medium text-sm">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Clients
      </button>

      {/* Header Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{customer.name}</h1>
          <div className="flex items-center gap-4 mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
             <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" />{customer.email}</span>
             <span className="text-slate-300 dark:text-slate-600">|</span>
             <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{customer.creditTerm} Day Terms</span>
             <span className="text-slate-300 dark:text-slate-600">|</span>
             <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${customer.status === 'ACTIVE' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'}`}>
                {customer.status}
             </span>
          </div>
        </div>
        
        <div className="flex gap-3">
           <div className="flex bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600 p-1">
                <button 
                    onClick={handleDownloadCSV}
                    className="px-4 py-2 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-600 hover:text-slate-800 dark:hover:text-white hover:shadow-sm rounded-lg text-sm font-semibold flex items-center transition-all"
                    title="Export CSV for Excel"
                >
                    <FileText className="w-4 h-4 mr-2"/> CSV
                </button>
                <div className="w-px bg-slate-200 dark:bg-slate-600 my-1 mx-1"></div>
                <button 
                    onClick={handleDownloadPDF}
                    className="px-4 py-2 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-600 hover:text-slate-800 dark:hover:text-white hover:shadow-sm rounded-lg text-sm font-semibold flex items-center transition-all"
                    title="Export PDF Statement"
                >
                    <FileDown className="w-4 h-4 mr-2"/> PDF
                </button>
           </div>

           <button 
             onClick={() => updateCustomer(customerId, { status: customer.status === 'ACTIVE' ? 'ON_HOLD' : 'ACTIVE' })}
             className="px-5 py-2 border border-slate-200 dark:border-slate-600 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-bold text-sm transition-colors"
           >
             {customer.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
           </button>
           <button 
             onClick={handleNewTransaction}
             className="px-6 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white rounded-xl font-bold text-sm flex items-center shadow-lg shadow-slate-200 dark:shadow-none transition-all hover:translate-y-[-1px]"
           >
             <Plus className="w-4 h-4 mr-2" /> New Entry
           </button>
        </div>
      </div>

      {/* Alerts */}
      {(summary.isOverdue || summary.isOverLimit) && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-2xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
           <div className="flex items-start gap-4">
               <div className="bg-red-100 dark:bg-red-900/50 p-2 rounded-lg">
                 <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0" />
               </div>
               <div>
                 <h3 className="font-bold text-red-900 dark:text-red-400">Account Action Required</h3>
                 <p className="text-red-700 dark:text-red-300 text-sm mt-1 leading-relaxed">
                   {summary.isOverdue && "This account has overdue invoices. "}
                   {summary.isOverLimit && "Credit limit has been exceeded. "}
                   Please resolve before processing further deliveries.
                 </p>
               </div>
           </div>
           
           <div className="flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
               <button 
                 onClick={() => handleAiAction('EMAIL')}
                 className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl text-sm font-bold shadow-sm hover:bg-red-50 dark:hover:bg-red-900/40 transition-colors whitespace-nowrap"
               >
                   <Mail className="w-4 h-4" /> Draft Reminder
               </button>
               
               {customer.status === 'ACTIVE' && (
                   <button 
                     onClick={() => updateCustomer(customerId, { status: 'ON_HOLD' })}
                     className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-md transition-colors whitespace-nowrap"
                   >
                       <Ban className="w-4 h-4" /> Place On Hold
                   </button>
               )}
           </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Left Column: Stats & Actions */}
        <div className="space-y-8">
           {/* Financial Summary */}
           <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-2xl p-8 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 dark:bg-slate-700 rounded-full blur-3xl -mr-32 -mt-32 opacity-50 pointer-events-none"></div>
              
              <div className="relative z-10">
                <div className="text-slate-400 text-sm font-bold uppercase tracking-wider mb-2">Current Balance</div>
                <div className="text-5xl font-bold mb-8 tracking-tight">${summary.balance.toLocaleString()}</div>
                
                <div className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-700/50">
                   <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Credit Limit</div>
                      <div className="font-semibold text-lg text-slate-200">${customer.creditLimit.toLocaleString()}</div>
                   </div>
                   <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Available</div>
                      <div className={`font-semibold text-lg ${summary.availableCredit < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          ${summary.availableCredit.toLocaleString()}
                      </div>
                   </div>
                </div>
              </div>
           </div>

           {/* Market Standing (Rankings) */}
           <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-100 dark:border-slate-700">
             <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                 <Trophy className="w-5 h-5 text-amber-500" />
                 Market Standing
             </h3>
             <div className="space-y-6">
                 {/* Volume Rank */}
                 <div>
                     <div className="flex items-center justify-between mb-2">
                         <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Purchase Volume</span>
                         <span className="font-bold text-slate-700 dark:text-slate-200">#{volumeRank} <span className="text-xs text-slate-400 font-medium">/ {totalCustomers}</span></span>
                     </div>
                     <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                         <div className="bg-primary-500 h-2 rounded-full transition-all duration-700" style={{ width: `${Math.max(5, (1 - (volumeRank-1)/totalCustomers) * 100)}%` }}></div>
                     </div>
                 </div>

                 {/* Debt Rank */}
                 <div>
                     <div className="flex items-center justify-between mb-2">
                         <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Debt Ranking</span>
                         <span className="font-bold text-amber-600 dark:text-amber-500">#{balanceRank} <span className="text-xs text-slate-400 font-medium">/ {totalCustomers}</span></span>
                     </div>
                     <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                         <div className="bg-amber-500 h-2 rounded-full transition-all duration-700" style={{ width: `${Math.max(5, (1 - (balanceRank-1)/totalCustomers) * 100)}%` }}></div>
                     </div>
                 </div>
             </div>
           </div>

           {/* AI Tools */}
           <div id="ai-assistant" className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-2xl p-8 border border-indigo-100/50 dark:border-indigo-800/30 shadow-sm">
             <div className="flex items-center gap-2 mb-6">
                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm text-indigo-600 dark:text-indigo-400">
                    <Brain className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-slate-100">Smart Assistant</h3>
             </div>
             
             <div className="space-y-4">
                <button 
                    onClick={() => handleAiAction('EMAIL')}
                    disabled={aiLoading}
                    className="w-full flex items-center justify-between p-4 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl hover:border-indigo-200 dark:hover:border-indigo-700 hover:shadow-md transition-all text-sm font-bold text-slate-700 dark:text-slate-200 group"
                >
                    <span className="flex items-center gap-3">
                        <div className="bg-indigo-50 dark:bg-indigo-900/30 p-1.5 rounded-md text-indigo-500 dark:text-indigo-400 group-hover:text-indigo-600"><Mail className="w-4 h-4"/></div> 
                        Draft Payment Reminder
                    </span>
                </button>
                <button 
                    onClick={() => handleAiAction('RISK')}
                    disabled={aiLoading}
                    className="w-full flex items-center justify-between p-4 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl hover:border-indigo-200 dark:hover:border-indigo-700 hover:shadow-md transition-all text-sm font-bold text-slate-700 dark:text-slate-200 group"
                >
                     <span className="flex items-center gap-3">
                        <div className="bg-purple-50 dark:bg-purple-900/30 p-1.5 rounded-md text-purple-500 dark:text-purple-400 group-hover:text-purple-600"><FileText className="w-4 h-4"/></div> 
                        Analyze Credit Risk
                    </span>
                </button>
             </div>

             {aiLoading && (
                 <div className="mt-6 text-sm text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-2">
                    <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>
                    Processing AI Insights...
                 </div>
             )}

             {aiContent && !aiLoading && (
                 <div className="mt-6 p-6 bg-white dark:bg-slate-800 rounded-xl border border-indigo-50 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300 shadow-sm leading-relaxed">
                    <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-50 dark:border-slate-700">
                        <span className="font-bold text-xs uppercase text-slate-400 tracking-wider">{aiMode === 'EMAIL' ? 'Generated Draft' : 'Risk Assessment'}</span>
                        <button onClick={() => setAiContent(null)} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700">Clear</button>
                    </div>
                    <p className="whitespace-pre-line">{aiContent}</p>
                 </div>
             )}
           </div>
        </div>

        {/* Right Column: Transactions & Chart */}
        <div className="xl:col-span-2 space-y-8 min-w-0">
            {/* Balance History Chart */}
            <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-6">Balance History</h3>
                <div className="h-64 w-full">
                    {chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData}>
                                <defs>
                                    <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" hide />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip 
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)', backgroundColor: '#fff'}}
                                    itemStyle={{color: '#1e293b', fontWeight: 'bold'}}
                                />
                                <Area type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorBalance)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                         <div className="flex items-center justify-center h-full text-slate-400 italic">No balance history available</div>
                    )}
                </div>
            </div>

            {/* Transaction List */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-50 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-700/30">
                    <h3 className="font-bold text-slate-800 dark:text-slate-100">Transaction History</h3>
                </div>
                <div className="divide-y divide-slate-50 dark:divide-slate-700">
                    {customerTx.length === 0 && (
                        <div className="p-10 text-center text-slate-400 font-medium">No transactions recorded yet.</div>
                    )}
                    {customerTx.map(tx => {
                        const isPending = tx.status === 'PENDING';
                        const isOverdue = overdueMap.get(tx.id);
                        
                        return (
                        <div key={tx.id} className={`p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${isPending ? 'bg-amber-50/30 dark:bg-amber-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}>
                            <div className="flex items-start gap-5">
                                <div className={`mt-1 p-3 rounded-xl shrink-0 ${
                                    isPending ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' : 
                                    tx.type === 'INVOICE' ? 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300' : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                                }`}>
                                    {isPending ? <Package className="w-5 h-5" /> : 
                                     tx.type === 'INVOICE' ? <Truck className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                                </div>
                                <div>
                                    <div className="flex items-center gap-3">
                                        <div className="font-bold text-slate-800 dark:text-slate-100 text-base">{tx.details}</div>
                                        {isPending && <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-md uppercase tracking-wide">Pending</span>}
                                        {isOverdue && (
                                            <span className="flex items-center gap-1 text-[10px] font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-md uppercase tracking-wide animate-pulse">
                                                <AlertCircle className="w-3 h-3" /> Overdue
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 flex items-center gap-2">
                                        <span className={isOverdue ? "text-red-500 dark:text-red-400 font-bold" : ""}>{tx.date}</span>
                                        <span className="text-slate-300 dark:text-slate-600">•</span>
                                        {/* Display Reference for Payment or Invoice Number */}
                                        <span>{tx.type === 'INVOICE' && !isPending ? `${tx.invoiceNumber}` : (isPending ? 'Order Placed' : (tx.reference || 'Payment'))}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pl-14 sm:pl-0">
                                <div className="text-right">
                                    <div className={`text-lg font-bold ${isPending ? 'text-slate-400' : (tx.type === 'INVOICE' ? 'text-slate-900 dark:text-white' : 'text-emerald-600 dark:text-emerald-400')}`}>
                                        {isPending ? '' : (tx.type === 'INVOICE' ? '+' : '-')}${tx.totalValue.toLocaleString(undefined, {minimumFractionDigits: 2})}
                                    </div>
                                    {!isPending && <div className="text-xs text-slate-400 font-medium">Bal: ${tx.runningBalanceSnapshot.toLocaleString()}</div>}
                                </div>
                                {isPending && (
                                    <button 
                                        onClick={() => handleFinalizeOrder(tx)}
                                        className="text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white px-4 py-2 rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 flex items-center gap-2 shadow-lg shadow-slate-200 dark:shadow-none transition-all hover:translate-x-1"
                                    >
                                        Deliver <ArrowRight className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        </div>
                    )})}
                </div>
            </div>
        </div>
      </div>

      <TransactionModal 
        isOpen={isTxModalOpen} 
        onClose={() => setTxModalOpen(false)} 
        onSubmit={addTransaction}
        onUpdate={updateTransaction}
        customerId={customerId}
        initialData={selectedTx}
        defaultToFinalize={openAsFinalize}
      />
    </div>
  );
};

export default CustomerDetail;