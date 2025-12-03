import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { DollarSign, AlertTriangle, TrendingUp, Droplets, Award, FileDown, Calendar, FileText, ChevronDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const Dashboard: React.FC = () => {
  const { customers, transactions, getCustomerSummary, theme } = useStore();
  
  // Date Range State for Report
  const now = new Date();
  const [reportStartDate, setReportStartDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]);

  const customerSummaries = customers.map(c => ({
    ...c,
    ...getCustomerSummary(c.id)
  }));

  // Sort by balance descending (highest debt first) for the list
  const sortedCustomers = [...customerSummaries].sort((a, b) => b.balance - a.balance);

  const totalOutstanding = customerSummaries.reduce((acc, c) => acc + c.balance, 0);
  const overdueCustomers = customerSummaries.filter(c => c.isOverdue || c.isOverLimit);
  const totalOverdueAmount = customerSummaries.reduce((acc, c) => acc + c.overdueAmount, 0);
  
  // Chart Data: Volume Distribution (Pie Chart) -- Replaced with Bar Chart per previous instructions, keeping Bar
  const totalDiesel = transactions
    .filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED' && t.product === 'DIESEL')
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  const totalPetrol = transactions
    .filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED' && t.product === 'PETROL')
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  // Daily Product Split Calculation
  const dailyData = useMemo(() => {
    const map = new Map<string, { date: string; Diesel: number; Petrol: number }>();
    
    // Create breakdown
    transactions.forEach(t => {
        if (t.type === 'INVOICE' && t.status === 'COMPLETED' && t.date >= reportStartDate && t.date <= reportEndDate) {
            const date = t.date;
            if (!map.has(date)) {
                map.set(date, { date, Diesel: 0, Petrol: 0 });
            }
            const entry = map.get(date)!;
            if (t.product === 'DIESEL') entry.Diesel += (t.quantity || 0);
            if (t.product === 'PETROL') entry.Petrol += (t.quantity || 0);
        }
    });

    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [transactions, reportStartDate, reportEndDate]);


  // Calculate Top Customers by Product
  const productVolumes: Record<string, Record<string, number>> = { DIESEL: {}, PETROL: {} };
  transactions.forEach(t => {
      if(t.type === 'INVOICE' && t.status === 'COMPLETED' && t.product) {
          const prod = t.product as 'DIESEL' | 'PETROL';
          if(!productVolumes[prod]) productVolumes[prod] = {};
          productVolumes[prod][t.customerId] = (productVolumes[prod][t.customerId] || 0) + (t.quantity || 0);
      }
  });

  const getTopCustomer = (product: string) => {
      const vols = productVolumes[product] || {};
      let maxVol = 0;
      let topCustomerId = null;
      Object.entries(vols).forEach(([cId, vol]) => {
          if(vol > maxVol) {
              maxVol = vol;
              topCustomerId = cId;
          }
      });
      const customer = customers.find(c => c.id === topCustomerId);
      return customer ? { name: customer.name, volume: maxVol } : null;
  };

  const topDiesel = getTopCustomer('DIESEL');
  const topPetrol = getTopCustomer('PETROL');

  // Helper to aggregate report data
  const getReportData = () => {
    // Filter transactions for the selected range
    const rangeTx = transactions.filter(t => {
        if (t.type !== 'INVOICE' || t.status !== 'COMPLETED') return false;
        return t.date >= reportStartDate && t.date <= reportEndDate;
    });

    // Group by Customer for Report
    const customerSales: Record<string, {name: string, diesel: number, petrol: number, total: number}> = {};
    customers.forEach(c => {
        customerSales[c.id] = { name: c.name, diesel: 0, petrol: 0, total: 0 };
    });

    rangeTx.forEach(t => {
        if (customerSales[t.customerId]) {
            if (t.product === 'DIESEL') customerSales[t.customerId].diesel += (t.quantity || 0);
            if (t.product === 'PETROL') customerSales[t.customerId].petrol += (t.quantity || 0);
            customerSales[t.customerId].total += t.totalValue;
        }
    });

    const mRevenue = rangeTx.reduce((sum, t) => sum + t.totalValue, 0);
    const mDiesel = rangeTx.filter(t => t.product === 'DIESEL').reduce((sum, t) => sum + (t.quantity || 0), 0);
    const mPetrol = rangeTx.filter(t => t.product === 'PETROL').reduce((sum, t) => sum + (t.quantity || 0), 0);

    const rows = Object.values(customerSales)
        .filter(c => c.total > 0)
        .sort((a, b) => b.total - a.total);

    return { mRevenue, mDiesel, mPetrol, rows };
  };

  const handleDownloadMonthlyReport = () => {
    const { mRevenue, mDiesel, mPetrol, rows } = getReportData();

    // Generate PDF
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(15, 23, 42); // Slate 900
    doc.rect(0, 0, 210, 40, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text(`Flawless Report`, 14, 20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184); // Slate 400
    doc.text(`Sales Performance | ${reportStartDate} to ${reportEndDate}`, 14, 28);

    // Summary Box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 50, 182, 30, 3, 3, 'FD');

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("Total Revenue", 20, 60);
    doc.text("Total Diesel", 85, 60);
    doc.text("Total Petrol", 150, 60);

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`$${mRevenue.toLocaleString()}`, 20, 70);
    doc.setTextColor(99, 102, 241); // Indigo
    doc.text(`${mDiesel.toLocaleString()} L`, 85, 70);
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text(`${mPetrol.toLocaleString()} L`, 150, 70);

    // Table
    const tableData = rows.map(c => [
            c.name, 
            c.diesel.toLocaleString(), 
            c.petrol.toLocaleString(), 
            `$${c.total.toLocaleString(undefined, {minimumFractionDigits: 2})}`
        ]);

    autoTable(doc, {
        head: [['Customer', 'Diesel (L)', 'Petrol (L)', 'Total Sales']],
        body: tableData,
        startY: 90,
        theme: 'plain',
        headStyles: { 
            fillColor: [241, 245, 249], 
            textColor: [71, 85, 105],
            fontStyle: 'bold',
            fontSize: 9
        },
        bodyStyles: {
            textColor: [51, 65, 85],
            fontSize: 9,
            cellPadding: 4
        },
        columnStyles: {
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right', fontStyle: 'bold' }
        },
        didDrawBorder: (data) => {
             // Custom styling if needed
        }
    });

    doc.save(`Flawless_Report_${reportStartDate}_to_${reportEndDate}.pdf`);
  };

  const handleDownloadMonthlyCSV = () => {
    const { rows } = getReportData();
    
    const headers = ['Customer Name', 'Diesel (L)', 'Petrol (L)', 'Total Sales ($)'];
    const csvRows = rows.map(c => [
        `"${c.name}"`,
        c.diesel,
        c.petrol,
        c.total.toFixed(2)
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...csvRows.map(r => r.join(','))].join('\n');
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `Flawless_Report_${reportStartDate}_to_${reportEndDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col xl:flex-row justify-between items-end gap-6">
        <div>
           <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Overview</h2>
           <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Welcome back. Here's what's happening today.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 justify-end">
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 shadow-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <input 
                    type="date" 
                    value={reportStartDate} 
                    onChange={e => setReportStartDate(e.target.value)} 
                    className="text-sm text-slate-600 dark:text-slate-300 font-medium outline-none bg-transparent w-32 dark:invert-0"
                />
                <span className="text-slate-300 mx-1">/</span>
                <input 
                    type="date" 
                    value={reportEndDate} 
                    onChange={e => setReportEndDate(e.target.value)} 
                    className="text-sm text-slate-600 dark:text-slate-300 font-medium outline-none bg-transparent w-32"
                />
            </div>
            
            <div className="flex bg-slate-800 dark:bg-slate-700 rounded-xl overflow-hidden shadow-lg shadow-slate-200 dark:shadow-slate-900/20">
                 <button 
                    onClick={handleDownloadMonthlyReport}
                    className="flex items-center gap-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2.5 font-medium transition-colors text-sm border-r border-slate-700 dark:border-slate-600"
                >
                    <FileDown className="w-4 h-4" />
                    <span>Report</span>
                </button>
                 <button 
                    onClick={handleDownloadMonthlyCSV}
                    className="flex items-center gap-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white px-4 py-2.5 font-medium transition-colors text-sm"
                >
                    <FileText className="w-4 h-4" />
                    <span>CSV</span>
                </button>
            </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-700 flex flex-col justify-between h-32 hover:translate-y-[-2px] transition-transform duration-300">
           <div className="flex justify-between items-start">
               <div className="p-2.5 bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded-xl">
                 <DollarSign className="w-5 h-5" />
               </div>
               <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Volume</span>
           </div>
           <div>
             <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
               {transactions.filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED').reduce((sum, t) => sum + (t.quantity || 0), 0).toLocaleString()} <span className="text-sm font-medium text-slate-400">L</span>
             </div>
             <div className="text-xs text-slate-400 font-medium mt-1">Life-to-date sales</div>
           </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-700 flex flex-col justify-between h-32 hover:translate-y-[-2px] transition-transform duration-300">
           <div className="flex justify-between items-start">
               <div className="p-2.5 bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 rounded-xl">
                 <AlertTriangle className="w-5 h-5" />
               </div>
               <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Receivables</span>
           </div>
           <div>
             <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">${totalOutstanding.toLocaleString()}</div>
             <div className="text-xs font-medium mt-1 text-red-500 dark:text-red-400">
                 ${totalOverdueAmount.toLocaleString()} Overdue
             </div>
           </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] dark:shadow-none border border-slate-100 dark:border-slate-700 flex flex-col justify-between h-32 hover:translate-y-[-2px] transition-transform duration-300">
           <div className="flex justify-between items-start">
               <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 dark:text-emerald-400 rounded-xl">
                 <TrendingUp className="w-5 h-5" />
               </div>
               <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Clients</span>
           </div>
           <div>
             <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">{customers.filter(c => c.status === 'ACTIVE').length}</div>
             <div className="text-xs text-slate-400 font-medium mt-1">Currently active accounts</div>
           </div>
        </div>

        <div className="bg-gradient-to-br from-primary-600 to-primary-800 p-6 rounded-2xl shadow-lg shadow-primary-500/20 dark:shadow-none text-white flex flex-col justify-between h-32">
           <div className="flex justify-between items-start">
               <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                 <Droplets className="w-5 h-5 text-white" />
               </div>
               <span className="text-[10px] uppercase font-bold text-primary-100 tracking-wider">Product Split</span>
           </div>
           <div className="flex items-end justify-between">
              <div>
                 <div className="text-2xl font-bold">{Math.round((totalDiesel / (totalDiesel + totalPetrol || 1)) * 100)}%</div>
                 <div className="text-xs text-primary-100 font-medium mt-1">Diesel Share</div>
              </div>
              <div className="h-8 w-px bg-white/20"></div>
               <div className="text-right">
                 <div className="text-2xl font-bold">{Math.round((totalPetrol / (totalDiesel + totalPetrol || 1)) * 100)}%</div>
                 <div className="text-xs text-primary-100 font-medium mt-1">Petrol Share</div>
              </div>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Daily Sales Split</h3>
                    <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-3 py-1 rounded-full">{dailyData.length} Days Active</div>
                </div>
                <div className="h-72 w-full">
                    {dailyData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dailyData} margin={{top: 10, right: 30, left: 0, bottom: 0}}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} minTickGap={30} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                <Tooltip 
                                    formatter={(value: number) => [`${value.toLocaleString()} L`, 'Volume']}
                                    cursor={{fill: 'rgba(241,245,249,0.4)'}}
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px', backgroundColor: '#fff'}}
                                    itemStyle={{color: '#1e293b', fontWeight: 600}}
                                />
                                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
                                <Bar dataKey="Diesel" stackId="a" fill="#6366f1" radius={[0, 0, 4, 4]} barSize={20} />
                                <Bar dataKey="Petrol" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex items-center justify-center h-full text-slate-400 italic">No sales data for selected period</div>
                    )}
                </div>
            </div>
            
            {/* Top Performers Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                    <div className="absolute right-0 top-0 p-6 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <Award className="w-32 h-32 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Top Diesel Client</h4>
                    </div>
                    {topDiesel ? (
                        <div>
                            <div className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{topDiesel.name}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">{topDiesel.volume.toLocaleString()} Litres</div>
                        </div>
                    ) : (
                        <div className="text-sm text-slate-400 italic">No data available</div>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 relative overflow-hidden group">
                    <div className="absolute right-0 top-0 p-6 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
                        <Award className="w-32 h-32 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="flex items-center gap-2 mb-4">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Top Petrol Client</h4>
                    </div>
                     {topPetrol ? (
                        <div>
                            <div className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">{topPetrol.name}</div>
                            <div className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">{topPetrol.volume.toLocaleString()} Litres</div>
                        </div>
                    ) : (
                        <div className="text-sm text-slate-400 italic">No data available</div>
                    )}
                </div>
            </div>
        </div>

        {/* Alerts / Actions */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 h-fit min-w-0">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center">
                 <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            Attention Required
          </h3>
          <div className="space-y-4">
            {overdueCustomers.length === 0 && (
                <div className="text-center py-8">
                    <div className="inline-block p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 rounded-full mb-2">
                        <Award className="w-6 h-6" />
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">All accounts are in good standing.</p>
                </div>
            )}
            {overdueCustomers.map(c => (
              <div key={c.id} className="p-4 bg-white dark:bg-slate-700/50 border border-slate-100 dark:border-slate-700 rounded-xl shadow-[0_2px_8px_-2px_rgba(0,0,0,0.05)] hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{c.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${c.isOverdue ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'}`}>
                        {c.isOverdue ? 'OVERDUE' : 'LIMIT EXCEEDED'}
                    </span>
                </div>
                <div className="flex items-baseline gap-1">
                   <span className="text-xs text-slate-400">Due:</span>
                   <span className="text-sm font-bold text-slate-700 dark:text-slate-200">${c.balance.toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-600 h-1 mt-3 rounded-full overflow-hidden">
                    <div className={`h-full ${c.isOverdue ? 'bg-red-500' : 'bg-amber-500'}`} style={{width: '100%'}}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* NEW: Customer Account Overview List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
          <div className="p-6 border-b border-slate-50 dark:border-slate-700 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Account Status</h3>
              <button className="text-sm text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 font-medium flex items-center gap-1">
                  View All <ChevronDown className="w-4 h-4" />
              </button>
          </div>
          <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 font-semibold text-xs uppercase tracking-wider">
                      <tr>
                          <th className="px-6 py-4 rounded-tl-lg">Customer</th>
                          <th className="px-6 py-4">Credit Limit</th>
                          <th className="px-6 py-4">Balance</th>
                          <th className="px-6 py-4">Utilization</th>
                          <th className="px-6 py-4 rounded-tr-lg">Health</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                      {sortedCustomers.map((c) => {
                          const utilization = Math.min(100, Math.max(0, (c.balance / c.creditLimit) * 100));
                          const utilColor = utilization > 90 ? 'bg-red-500' : utilization > 75 ? 'bg-amber-500' : 'bg-emerald-500';
                          
                          return (
                            <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors">
                                <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-200">{c.name}</td>
                                <td className="px-6 py-4 text-slate-500 dark:text-slate-400 font-medium">${c.creditLimit.toLocaleString()}</td>
                                <td className={`px-6 py-4 font-bold ${(c.isOverdue || c.isOverLimit) ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-200'}`}>
                                    ${c.balance.toLocaleString()}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-600 rounded-full overflow-hidden">
                                            <div className={`h-full rounded-full ${utilColor}`} style={{width: `${utilization}%`}}></div>
                                        </div>
                                        <span className="text-xs text-slate-400 font-medium w-8 text-right">{utilization.toFixed(0)}%</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {c.isOverdue ? (
                                        <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                            <span className="text-xs font-bold">Action Needed</span>
                                        </div>
                                    ) : c.isOverLimit ? (
                                        <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                            <span className="text-xs font-bold">Check Limit</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                            <span className="text-xs font-bold">Healthy</span>
                                        </div>
                                    )}
                                </td>
                            </tr>
                          );
                      })}
                  </tbody>
              </table>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;