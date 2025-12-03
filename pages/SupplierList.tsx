import React, { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { Plus, Search, Truck, ChevronRight, FileDown, Calendar, FileText, Wallet, ShoppingCart, TrendingUp } from 'lucide-react';
import { Supplier } from '../types';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface SupplierListProps {
  onSelectSupplier: (id: string) => void;
}

const SupplierList: React.FC<SupplierListProps> = ({ onSelectSupplier }) => {
  const { suppliers, addSupplier, getSupplierSummary, supplierTransactions } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Reporting state
  const now = new Date();
  const [reportStart, setReportStart] = useState(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]);
  const [reportEnd, setReportEnd] = useState(new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]);

  // Form State
  const [newSupplier, setNewSupplier] = useState<Partial<Supplier>>({
    name: '', email: '', phone: '', contactPerson: '', status: 'ACTIVE'
  });

  // Global Analytics
  const totalBalanceDue = suppliers.reduce((acc, s) => acc + getSupplierSummary(s.id).balance, 0);
  const activeSuppliersCount = suppliers.filter(s => s.status === 'ACTIVE').length;
  
  // Calculate total purchases in current month for KPI
  const currentMonthPurchases = supplierTransactions
    .filter(t => {
        const d = new Date(t.date);
        return t.type === 'BILL' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((acc, t) => acc + t.totalValue, 0);

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSupplier.name && newSupplier.email) {
      addSupplier(newSupplier as any);
      setShowAddModal(false);
      setNewSupplier({ name: '', email: '', phone: '', contactPerson: '', status: 'ACTIVE' });
    }
  };

  const getPurchaseReportData = () => {
     const rangeTx = supplierTransactions.filter(t => 
         t.type === 'BILL' && t.date >= reportStart && t.date <= reportEnd
     );

     const reportRows = suppliers.map(s => {
         const sTx = rangeTx.filter(t => t.supplierId === s.id);
         const diesel = sTx.filter(t => t.product === 'DIESEL').reduce((acc, t) => acc + (t.quantity || 0), 0);
         const petrol = sTx.filter(t => t.product === 'PETROL').reduce((acc, t) => acc + (t.quantity || 0), 0);
         const totalCost = sTx.reduce((acc, t) => acc + t.totalValue, 0);
         return { name: s.name, diesel, petrol, totalCost };
     }).filter(r => r.totalCost > 0 || r.diesel > 0 || r.petrol > 0);

     const totalDiesel = reportRows.reduce((a,b) => a + b.diesel, 0);
     const totalPetrol = reportRows.reduce((a,b) => a + b.petrol, 0);
     const grandTotal = reportRows.reduce((a,b) => a + b.totalCost, 0);

     return { reportRows, totalDiesel, totalPetrol, grandTotal };
  };

  const handleDownloadPDF = () => {
    const { reportRows, totalDiesel, totalPetrol, grandTotal } = getPurchaseReportData();
    const doc = new jsPDF();

    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text("Flawless - Purchase Report", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Period: ${reportStart} to ${reportEnd}`, 14, 28);

    // Summary
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 35, 180, 25, 3, 3, 'FD');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Total Diesel Bought", 20, 42);
    doc.text("Total Petrol Bought", 80, 42);
    doc.text("Total Cost", 140, 42);

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`${totalDiesel.toLocaleString()} L`, 20, 50);
    doc.text(`${totalPetrol.toLocaleString()} L`, 80, 50);
    doc.text(`$${grandTotal.toLocaleString()}`, 140, 50);

    const tableData = reportRows.map(r => [
        r.name,
        r.diesel.toLocaleString(),
        r.petrol.toLocaleString(),
        `$${r.totalCost.toLocaleString()}`
    ]);

    autoTable(doc, {
        head: [['Supplier', 'Diesel (L)', 'Petrol (L)', 'Total Cost']],
        body: tableData,
        startY: 70,
        theme: 'plain',
        headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: 'bold' },
        columnStyles: {
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right', fontStyle: 'bold' }
        }
    });

    doc.save(`Purchase_Report_${reportStart}_${reportEnd}.pdf`);
  };

  const handleDownloadCSV = () => {
      const { reportRows } = getPurchaseReportData();
      const headers = ['Supplier Name', 'Diesel (L)', 'Petrol (L)', 'Total Cost ($)'];
      const csvRows = reportRows.map(r => [
          `"${r.name}"`, r.diesel, r.petrol, r.totalCost.toFixed(2)
      ]);
      
      const csvContent = "\uFEFF" + [headers.join(','), ...csvRows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Purchase_Report_${reportStart}_${reportEnd}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
       <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
           <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Suppliers</h2>
           <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Manage fuel vendors and track accounts payable.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all font-medium shadow-lg shadow-slate-200 dark:shadow-none hover:translate-y-[-1px]"
        >
          <Plus className="w-5 h-5" />
          Add Supplier
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-4">
               <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-xl">
                   <Wallet className="w-6 h-6" />
               </div>
               <div>
                   <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Payables</div>
                   <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">${totalBalanceDue.toLocaleString()}</div>
               </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-4">
               <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
                   <ShoppingCart className="w-6 h-6" />
               </div>
               <div>
                   <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Vendors</div>
                   <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{activeSuppliersCount}</div>
               </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex items-center gap-4">
               <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
                   <TrendingUp className="w-6 h-6" />
               </div>
               <div>
                   <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Purchases (This Month)</div>
                   <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">${currentMonthPurchases.toLocaleString()}</div>
               </div>
          </div>
      </div>

      {/* Reports & Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col xl:flex-row gap-4 justify-between items-center shadow-sm">
          <div className="relative flex-1 w-full xl:w-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search suppliers..." 
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-sm font-medium bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-white"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 w-full xl:w-auto overflow-x-auto pb-1 xl:pb-0">
               <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl px-3 py-2 text-sm text-slate-600 dark:text-slate-300">
                   <Calendar className="w-4 h-4 text-slate-400" />
                   <input type="date" value={reportStart} onChange={e => setReportStart(e.target.value)} className="bg-transparent outline-none w-28 dark:invert-0" />
                   <span className="text-slate-300">to</span>
                   <input type="date" value={reportEnd} onChange={e => setReportEnd(e.target.value)} className="bg-transparent outline-none w-28 dark:invert-0" />
               </div>
               <button onClick={handleDownloadPDF} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 px-4 py-2.5 rounded-xl text-slate-700 dark:text-slate-200 text-sm font-bold transition-colors">
                   <FileDown className="w-4 h-4" /> PDF Report
               </button>
               <button onClick={handleDownloadCSV} className="flex items-center gap-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 px-4 py-2.5 rounded-xl text-slate-700 dark:text-slate-200 text-sm font-bold transition-colors">
                   <FileText className="w-4 h-4" /> CSV
               </button>
          </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSuppliers.map(supplier => {
              const summary = getSupplierSummary(supplier.id);
              return (
                  <div key={supplier.id} onClick={() => onSelectSupplier(supplier.id)} className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 hover:shadow-xl hover:shadow-slate-200/50 dark:hover:shadow-none transition-all cursor-pointer hover:border-indigo-200 dark:hover:border-indigo-700 relative overflow-hidden">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <Truck className="w-7 h-7" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 line-clamp-1">{supplier.name}</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{supplier.contactPerson}</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                          <div className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase">Balance Due</span>
                              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">${summary.balance.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm px-1">
                              <span className="text-slate-500 dark:text-slate-400">Total Diesel</span>
                              <span className="font-medium text-slate-700 dark:text-slate-200">{summary.totalDiesel.toLocaleString()} L</span>
                          </div>
                          <div className="flex justify-between text-sm px-1">
                              <span className="text-slate-500 dark:text-slate-400">Total Petrol</span>
                              <span className="font-medium text-slate-700 dark:text-slate-200">{summary.totalPetrol.toLocaleString()} L</span>
                          </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-slate-50 dark:border-slate-700 flex justify-between items-center">
                           <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${supplier.status === 'ACTIVE' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-red-100 text-red-700'}`}>
                               {supplier.status}
                           </span>
                           <div className="flex items-center text-indigo-600 dark:text-indigo-400 text-sm font-bold group-hover:translate-x-1 transition-transform">
                               View Account <ChevronRight className="w-4 h-4 ml-1" />
                           </div>
                      </div>
                  </div>
              );
          })}
      </div>

      {/* Add Supplier Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60]">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-8 animate-fade-in-up border border-slate-100 dark:border-slate-700">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">New Supplier</h2>
                <form onSubmit={handleAddSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Company Name</label>
                        <input required type="text" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newSupplier.name} onChange={e => setNewSupplier({...newSupplier, name: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Email Address</label>
                        <input required type="email" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newSupplier.email} onChange={e => setNewSupplier({...newSupplier, email: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Phone</label>
                            <input type="text" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newSupplier.phone} onChange={e => setNewSupplier({...newSupplier, phone: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Contact Person</label>
                            <input type="text" className="w-full border border-slate-200 dark:border-slate-600 rounded-xl p-3 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all bg-white dark:bg-slate-700 text-slate-900 dark:text-white" value={newSupplier.contactPerson} onChange={e => setNewSupplier({...newSupplier, contactPerson: e.target.value})} />
                        </div>
                    </div>

                    <div className="flex gap-4 mt-8">
                        <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl font-medium transition-colors">Cancel</button>
                        <button type="submit" className="flex-1 py-3 bg-slate-900 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 font-bold shadow-lg shadow-slate-200 dark:shadow-none transition-all">Add Supplier</button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default SupplierList;