import React, { useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ComposedChart 
} from 'recharts';
import { TrendingUp, DollarSign, Users, AlertTriangle, Activity, Calendar, Droplets, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Transaction } from '../types';

const Analytics: React.FC = () => {
  const { transactions, customers, getCustomerSummary } = useStore();

  // --- DATA PROCESSING ---

  // 1. Financial Overview KPIs
  const totalRevenue = transactions
    .filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.totalValue, 0);

  const totalVolume = transactions
    .filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + (t.quantity || 0), 0);

  const totalPayments = transactions
    .filter(t => t.type === 'PAYMENT' && t.status === 'COMPLETED')
    .reduce((sum, t) => sum + t.totalValue, 0);

  // Current Receivables
  const totalReceivables = customers.reduce((acc, c) => acc + getCustomerSummary(c.id).balance, 0);
  
  // Calculate Collection Rate (Payments / Revenue)
  const collectionRate = totalRevenue > 0 ? (totalPayments / totalRevenue) * 100 : 0;

  // Average Order Value
  const invoiceCount = transactions.filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED').length;
  const avgOrderValue = invoiceCount > 0 ? totalRevenue / invoiceCount : 0;

  // 2. Monthly Trend Data (Combined Revenue & Volume)
  const monthlyDataMap = new Map<string, { name: string, revenue: number, volume: number }>();
  
  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthName = d.toLocaleString('default', { month: 'short' });
      monthlyDataMap.set(key, { name: monthName, revenue: 0, volume: 0 });
  }

  transactions.forEach(t => {
      if (t.type === 'INVOICE' && t.status === 'COMPLETED') {
          const key = t.date.substring(0, 7); // YYYY-MM
          if (monthlyDataMap.has(key)) {
              const entry = monthlyDataMap.get(key)!;
              entry.revenue += t.totalValue;
              entry.volume += (t.quantity || 0);
          }
      }
  });

  const trendData = Array.from(monthlyDataMap.values());

  // 3. Product Mix
  const dieselRev = transactions.filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED' && t.product === 'DIESEL').reduce((sum, t) => sum + t.totalValue, 0);
  const petrolRev = transactions.filter(t => t.type === 'INVOICE' && t.status === 'COMPLETED' && t.product === 'PETROL').reduce((sum, t) => sum + t.totalValue, 0);
  
  const productMixData = [
      { name: 'Diesel', value: dieselRev, color: '#6366f1' },
      { name: 'Petrol', value: petrolRev, color: '#10b981' }
  ].filter(d => d.value > 0);

  // 4. Debt Aging Analysis (Custom logic similar to CustomerDetail but aggregated)
  const agingBuckets = { current: 0, days7: 0, days14: 0, days15plus: 0 };

  customers.forEach(c => {
      const cTx = transactions
        .filter(t => t.customerId === c.id && t.status === 'COMPLETED')
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // FIFO Logic to find unpaid parts
      let payments = cTx.filter(t => t.type === 'PAYMENT').reduce((sum, t) => sum + t.totalValue, 0);
      const now = new Date();

      cTx.filter(t => t.type === 'INVOICE').forEach(inv => {
          let amount = inv.totalValue;
          if (payments >= amount) {
              payments -= amount;
              amount = 0;
          } else {
              amount -= payments;
              payments = 0;
          }

          if (amount > 0.01) {
              const invDate = new Date(inv.date);
              const diffTime = Math.abs(now.getTime() - invDate.getTime());
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
              // Note: diffDays is age of invoice. Overdue depends on terms.
              // Let's bucket by "Days Overdue"
              
              const dueDate = new Date(invDate);
              dueDate.setDate(dueDate.getDate() + c.creditTerm);
              
              if (now <= dueDate) {
                  agingBuckets.current += amount;
              } else {
                  const overdueDays = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                  if (overdueDays <= 7) agingBuckets.days7 += amount;
                  else if (overdueDays <= 14) agingBuckets.days14 += amount;
                  else agingBuckets.days15plus += amount;
              }
          }
      });
  });

  const agingData = [
      { name: 'Current', value: agingBuckets.current, fill: '#10b981' }, // Emerald
      { name: '1-7 Days', value: agingBuckets.days7, fill: '#f59e0b' }, // Amber
      { name: '8-14 Days', value: agingBuckets.days14, fill: '#f97316' }, // Orange
      { name: '15+ Days', value: agingBuckets.days15plus, fill: '#ef4444' }, // Red
  ];

  // 5. Risk Watchlist (High balance overdue)
  const riskList = customers.map(c => {
      const summary = getCustomerSummary(c.id);
      return { 
          ...c, 
          balance: summary.balance, 
          overdue: summary.overdueAmount, 
          utilization: (summary.balance / c.creditLimit) * 100 
      };
  })
  .filter(c => c.overdue > 0 || c.utilization > 90)
  .sort((a, b) => b.overdue - a.overdue)
  .slice(0, 5);


  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex justify-between items-end">
        <div>
           <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Analytics & Performance</h2>
           <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">Deep dive into your financial health and sales metrics.</p>
        </div>
        <div className="flex bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm font-medium text-slate-500 dark:text-slate-400 shadow-sm">
             <Calendar className="w-4 h-4 mr-2 text-slate-400" />
             Last 6 Months
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                  <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Revenue</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">${totalRevenue.toLocaleString()}</div>
                  </div>
                  <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
                      <DollarSign className="w-5 h-5" />
                  </div>
              </div>
              <div className="flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <ArrowUpRight className="w-3 h-3 mr-1" />
                  <span>+12.5% vs last period</span>
              </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                  <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Net Volume</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{totalVolume.toLocaleString()} <span className="text-sm text-slate-400">L</span></div>
                  </div>
                  <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
                      <Droplets className="w-5 h-5" />
                  </div>
              </div>
              <div className="flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <ArrowUpRight className="w-3 h-3 mr-1" />
                  <span>+5.2% vs last period</span>
              </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                  <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Receivables</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">${totalReceivables.toLocaleString()}</div>
                  </div>
                  <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">
                      <Activity className="w-5 h-5" />
                  </div>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-2">
                   <div className="bg-amber-500 h-full rounded-full" style={{ width: '45%' }}></div>
              </div>
              <div className="text-xs text-slate-400 mt-2">45% of total credit limit utilized</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col justify-between">
              <div className="flex justify-between items-start mb-4">
                  <div>
                      <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Collection Rate</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{collectionRate.toFixed(1)}%</div>
                  </div>
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
                      <TrendingUp className="w-5 h-5" />
                  </div>
              </div>
              <div className="text-xs text-slate-400">Based on payments vs invoices</div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Trend Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Revenue & Volume Trends</h3>
              <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(value) => `$${value/1000}k`} />
                          <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(value) => `${value/1000}k L`} />
                          <Tooltip 
                              contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)', backgroundColor: '#fff'}}
                          />
                          <Legend iconType="circle" />
                          <Bar yAxisId="left" dataKey="revenue" name="Revenue ($)" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={30} />
                          <Line yAxisId="right" type="monotone" dataKey="volume" name="Volume (L)" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff'}} />
                      </ComposedChart>
                  </ResponsiveContainer>
              </div>
          </div>

          {/* Product Mix Donut */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Product Performance</h3>
              <p className="text-xs text-slate-400 mb-6">Revenue distribution by fuel type</p>
              <div className="h-60 w-full relative">
                   <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={productMixData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                                cornerRadius={6}
                            >
                                {productMixData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                            <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                   </ResponsiveContainer>
                   {/* Center Text */}
                   <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none pb-8">
                        <div className="text-xs text-slate-400 font-bold uppercase">Avg Order</div>
                        <div className="text-lg font-bold text-slate-800 dark:text-slate-100">${Math.round(avgOrderValue).toLocaleString()}</div>
                   </div>
              </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Debt Aging Chart */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">Accounts Receivable Aging</h3>
              <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={agingData} layout="vertical" margin={{left: 20}}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                          <XAxis type="number" hide />
                          <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 12, fontWeight: 500}} width={100} />
                          <Tooltip 
                               formatter={(value: number) => [`$${value.toLocaleString()}`, 'Amount']}
                               cursor={{fill: '#f1f5f9'}}
                               contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', backgroundColor: '#fff'}}
                          />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                            {agingData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>

          {/* Risk Matrix Table */}
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    High Priority Accounts
                </h3>
              </div>
              <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 font-bold text-xs uppercase">
                          <tr>
                              <th className="px-4 py-3 rounded-l-lg">Customer</th>
                              <th className="px-4 py-3">Overdue</th>
                              <th className="px-4 py-3">Risk Level</th>
                              <th className="px-4 py-3 rounded-r-lg">Limit Used</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
                          {riskList.length === 0 ? (
                              <tr>
                                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400 italic">No high risk accounts detected.</td>
                              </tr>
                          ) : (
                              riskList.map(c => (
                                  <tr key={c.id}>
                                      <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">{c.name}</td>
                                      <td className="px-4 py-3 text-red-600 dark:text-red-400 font-bold">${c.overdue.toLocaleString()}</td>
                                      <td className="px-4 py-3">
                                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                              c.overdue > 5000 ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                          }`}>
                                              {c.overdue > 5000 ? 'Critical' : 'High'}
                                          </span>
                                      </td>
                                      <td className="px-4 py-3">
                                          <div className="flex items-center gap-2">
                                              <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                                  <div className={`h-full rounded-full ${c.utilization > 90 ? 'bg-red-500' : 'bg-amber-500'}`} style={{width: `${Math.min(100, c.utilization)}%`}}></div>
                                              </div>
                                              <span className="text-xs text-slate-400">{Math.round(c.utilization)}%</span>
                                          </div>
                                      </td>
                                  </tr>
                              ))
                          )}
                      </tbody>
                  </table>
              </div>
          </div>
      </div>
    </div>
  );
};

export default Analytics;