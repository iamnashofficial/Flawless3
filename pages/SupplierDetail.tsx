import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { ArrowLeft, Plus, Mail, Phone, FileText, FileDown, Trash2, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';
import SupplierTransactionModal from '../components/SupplierTransactionModal';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';

interface SupplierDetailProps {
  supplierId: string;
  onBack: () => void;
}

const SupplierDetail: React.FC<SupplierDetailProps> = ({ supplierId, onBack }) => {
  const { suppliers, deleteSupplier, supplierTransactions, addSupplierTransaction, getSupplierSummary } = useStore();
  const supplier = suppliers.find(s => s.id === supplierId);
  const [isTxModalOpen, setTxModalOpen] = useState(false);

  if (!supplier) return <div>Supplier not found</div>;

  const summary = getSupplierSummary(supplierId);
  const history = supplierTransactions
    .filter(t => t.supplierId === supplierId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // --- ANALYTICS DATA PREP ---
  
  // 1. Spend vs Payment Trend (Monthly)
  const monthlyTrendData = useMemo(() => {
      const map = new Map<string, { month: string; billed: number; paid: number }>();
      
      // Init last 6 months
      for(let i=5; i>=0; i--){
          const d = new Date();
          d.setMonth(d.getMonth() - i);
          const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
          map.set(key, { month: key, billed: 0, paid: 0 });
      }

      history.forEach(t => {
          const d = new Date(t.date);
          const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
          if(map.has(key)) {
              const entry = map.get(key)!;
              if(t.type === 'BILL') entry.billed += t.totalValue;
              if(t.type === 'PAYMENT') entry.paid += t.totalValue;
          }
      });
      return Array.from(map.values());
  }, [history]);

  // 2. Product Mix
  const productMixData = [
      { name: 'Diesel', value: summary.totalDiesel, color: '#6366f1' },
      { name: 'Petrol', value: summary.totalPetrol, color: '#10b981' }
  ].filter(d => d.value > 0);


  const handleDelete = () => {
    if(window.confirm('Are you sure you want to delete this supplier? This action cannot be undone.')) {
        deleteSupplier(supplierId);
        onBack();
    }
  };

  const handleDownloadStatement = (type: 'PDF' | 'CSV') => {
      const rows = history.map(t => ({
          date: t.date,
          ref: t.type === 'BILL' ? (t.invoiceNumber || 'BILL') : (t.reference || 'PAYMENT'),
          details: t.details,
          debit: t.type === 'BILL' ? t.totalValue : 0, 
          credit: t.type === 'PAYMENT' ? t.totalValue : 0, 
          balance: t.runningBalanceSnapshot
      })).reverse(); 

      if (type === 'PDF') {
          const doc = new jsPDF();
          doc.setFontSize(20);
          doc.setTextColor(15, 23, 42);
          doc.text("Supplier Statement", 14, 20);
          doc.setFontSize(10);
          doc.setTextColor(100, 116, 139);
          doc.text(`Supplier: ${supplier.name}`, 14, 30);
          doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 35);

          const tableData = rows.map(r => [
              r.date, r.ref, r.details,
              r.debit ? `$${r.debit.toFixed(2)}` : '-',
              r.credit ? `$${r.credit.toFixed(2)}` : '-',
              `$${r.balance.toFixed(2)}`
          ]);

          autoTable(doc, {
              head: [['Date', 'Ref', 'Details', 'Billed', 'Paid', 'Balance']],
              body: tableData,
              startY: 45,
              theme: 'plain',
              headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold' },
              styles: { fontSize: 9, cellPadding: 3 }
          });
          doc.save(`Supplier_Statement_${supplier.name}.pdf`);
      } else {
          const headers = ['Date', 'Reference', 'Details', 'Billed Amount', 'Paid Amount', 'Balance'];
          const csvRows = rows.map(r => [
              r.date, r.ref, `"${r.details}"`, r.debit.toFixed(2), r.credit.toFixed(2), r.balance.toFixed(2)
          ]);
          const csvContent = "\uFEFF" + [headers.join(','), ...csvRows.map(x => x.join(','))].join('\n');
          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `Supplier_Statement_${supplier.name}.csv`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
        <button onClick={onBack} className="flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors font-medium text-sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Suppliers
        </button>

        {/* Header */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row justify-between items-start gap-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">{supplier.name}</h1>
                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm font-medium text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" />{supplier.email}</span>
                    {supplier.phone && <span className="flex items-center gap-1.5"><Phone className="w-4 h-4" />{supplier.phone}</span>}
                    <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-xs uppercase font-bold text-slate-600 dark:text-slate-300">
                        {supplier.contactPerson}
                    </span>
                </div>
            </div>
            <div className="flex gap-3">
                <button onClick={() => handleDelete()} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Delete Supplier">
                    <Trash2 className="w-5 h-5" />
                </button>
                <div className="flex bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-600 p-1">
                     <button onClick={() => handleDownloadStatement('CSV')} className="px-3 py-2 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-600 rounded-lg text-sm font-semibold flex items-center transition-all"><FileText className="w-4 h-4 mr-2"/> CSV</button>
                     <div className="w-px bg-slate-200 dark:bg-slate-600 my-1 mx-1"></div>
                     <button onClick={() => handleDownloadStatement('PDF')} className="px-3 py-2 text-slate-500 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-600 rounded-lg text-sm font-semibold flex items-center transition-all"><FileDown className="w-4 h-4 mr-2"/> PDF</button>
                </div>
                <button 
                  onClick={() => setTxModalOpen(true)}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm flex items-center shadow-lg shadow-indigo-500/20 transition-all hover:translate-y-[-1px]"
                >
                  <Plus className="w-4 h-4 mr-2" /> Record Bill / Pay
                </button>
            </div>
        </div>

        {/* Stats & Analytics */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* KPI Cards */}
            <div className="space-y-6">
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Balance Due</div>
                    <div className="text-3xl font-bold text-slate-800 dark:text-slate-100">${summary.balance.toLocaleString()}</div>
                    <div className="text-xs text-slate-400 mt-2 font-medium">Current outstanding amount</div>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Purchases</div>
                    <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{(summary.totalDiesel + summary.totalPetrol).toLocaleString()} <span className="text-sm text-slate-400">L</span></div>
                    <div className="text-xs text-slate-400 mt-2 font-medium">Lifetime volume from vendor</div>
                </div>
            </div>

            {/* Spend Trend Chart */}
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 xl:col-span-2">
                 <div className="flex items-center justify-between mb-6">
                     <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                         <TrendingUp className="w-4 h-4 text-indigo-500" /> Payment & Spending Trend
                     </h3>
                 </div>
                 <div className="h-48 w-full">
                     <ResponsiveContainer width="100%" height="100%">
                         <BarChart data={monthlyTrendData} barGap={4}>
                             <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                             <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} dy={10} />
                             <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11}} tickFormatter={(val) => `$${val/1000}k`}/>
                             <Tooltip 
                                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '12px'}}
                                formatter={(val: number) => `$${val.toLocaleString()}`}
                             />
                             <Legend iconType="circle" wrapperStyle={{fontSize: '12px', paddingTop: '10px'}} />
                             <Bar dataKey="billed" name="Billed" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={20} />
                             <Bar dataKey="paid" name="Paid" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                         </BarChart>
                     </ResponsiveContainer>
                 </div>
            </div>
            
            {/* Product Split */}
             <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 xl:col-span-1">
                 <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
                     <PieChartIcon className="w-4 h-4 text-emerald-500" /> Purchase Mix
                 </h3>
                 <div className="h-40 w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                           <PieChart>
                               <Pie data={productMixData} innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                                   {productMixData.map((entry, index) => (
                                       <Cell key={`cell-${index}`} fill={entry.color} />
                                   ))}
                               </Pie>
                               <Tooltip formatter={(val: number) => `${val.toLocaleString()} L`} />
                               <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" wrapperStyle={{fontSize: '11px'}} />
                           </PieChart>
                      </ResponsiveContainer>
                 </div>
            </div>
        </div>

        {/* History Table */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-50 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-700/30">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">Transaction History</h3>
            </div>
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
                 {history.length === 0 && <div className="p-10 text-center text-slate-400">No transactions recorded.</div>}
                 {history.map(tx => (
                     <div key={tx.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                         <div className="flex items-center gap-4">
                             <div className={`p-3 rounded-xl ${tx.type === 'BILL' ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'}`}>
                                 <FileText className="w-5 h-5" />
                             </div>
                             <div>
                                 <div className="font-bold text-slate-800 dark:text-slate-100">{tx.details}</div>
                                 <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 flex gap-2">
                                     <span>{tx.date}</span>
                                     <span className="text-slate-300">•</span>
                                     <span>{tx.type === 'BILL' ? tx.invoiceNumber : tx.reference}</span>
                                 </div>
                             </div>
                         </div>
                         <div className="text-right">
                             <div className={`text-lg font-bold ${tx.type === 'BILL' ? 'text-slate-900 dark:text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                 {tx.type === 'BILL' ? '+' : '-'}${tx.totalValue.toLocaleString(undefined, {minimumFractionDigits: 2})}
                             </div>
                         </div>
                     </div>
                 ))}
            </div>
        </div>

        <SupplierTransactionModal 
            isOpen={isTxModalOpen}
            onClose={() => setTxModalOpen(false)}
            onSubmit={addSupplierTransaction}
            supplierId={supplierId}
        />
    </div>
  );
};

export default SupplierDetail;