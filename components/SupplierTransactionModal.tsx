import React, { useState } from 'react';
import { X, Calculator } from 'lucide-react';
import { ProductType } from '../types';

interface SupplierTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (tx: any) => void;
  supplierId: string;
}

const SupplierTransactionModal: React.FC<SupplierTransactionModalProps> = ({ isOpen, onClose, onSubmit, supplierId }) => {
  const [type, setType] = useState<'BILL' | 'PAYMENT'>('BILL');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Bill fields
  const [product, setProduct] = useState<ProductType>('DIESEL');
  const [quantity, setQuantity] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  
  // Payment fields
  const [amount, setAmount] = useState<number>(0);
  const [reference, setReference] = useState('');
  const [details, setDetails] = useState('');

  if (!isOpen) return null;

  // Auto-calc total for bill
  const billTotal = quantity * price;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const txData: any = {
      supplierId,
      date,
      type,
      status: 'COMPLETED',
      totalValue: type === 'BILL' ? billTotal : amount,
      details: type === 'BILL' 
        ? `${product} Purchase - ${quantity}L` 
        : details || `Payment: ${reference}`,
    };

    if (type === 'BILL') {
      txData.product = product;
      txData.quantity = Number(quantity);
      txData.pricePerLitre = Number(price);
      txData.invoiceNumber = invoiceNumber;
    } else {
      txData.reference = reference;
    }

    onSubmit(txData);
    onClose();
    resetForm();
  };

  const resetForm = () => {
    setType('BILL');
    setDate(new Date().toISOString().split('T')[0]);
    setProduct('DIESEL');
    setQuantity(0);
    setPrice(0);
    setInvoiceNumber('');
    setAmount(0);
    setReference('');
    setDetails('');
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up border border-slate-200 dark:border-slate-700">
        <div className="bg-slate-50 dark:bg-slate-700/50 p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Record Supplier Transaction
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Type Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => setType('BILL')}
                className={`flex-1 py-2 rounded-md text-sm font-semibold transition-all ${type === 'BILL' ? 'bg-white dark:bg-slate-600 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
              >
                Purchase (Bill)
              </button>
              <button
                type="button"
                onClick={() => setType('PAYMENT')}
                className={`flex-1 py-2 rounded-md text-sm font-semibold transition-all ${type === 'PAYMENT' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
              >
                Payment Out
              </button>
          </div>

          <div>
             <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Date</label>
             <input required type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
          </div>

          {type === 'BILL' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Product</label>
                   <select value={product} onChange={e => setProduct(e.target.value as ProductType)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-700 text-slate-900 dark:text-white">
                     <option value="DIESEL">Diesel</option>
                     <option value="PETROL">Petrol</option>
                   </select>
                 </div>
                 <div>
                   <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Supplier Invoice #</label>
                   <input required type="text" value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white" placeholder="INV-001" />
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-indigo-50/50 dark:bg-indigo-900/10 p-4 rounded-lg border border-indigo-100 dark:border-indigo-800">
                <div>
                   <label className="block text-xs font-semibold text-indigo-700 dark:text-indigo-400 uppercase mb-1">Quantity (Litres)</label>
                   <input required type="number" min="1" step="0.01" value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="w-full border border-indigo-200 dark:border-indigo-700 rounded-lg p-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                </div>
                <div>
                   <label className="block text-xs font-semibold text-indigo-700 dark:text-indigo-400 uppercase mb-1">Price / Litre</label>
                   <input required type="number" min="0.01" step="0.001" value={price} onChange={e => setPrice(Number(e.target.value))} className="w-full border border-indigo-200 dark:border-indigo-700 rounded-lg p-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white" />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
                <div>
                   <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Payment Reference</label>
                   <input required type="text" value={reference} onChange={e => setReference(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white" placeholder="Check #, Wire ID" />
                </div>
                <div>
                   <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Remarks</label>
                   <input type="text" value={details} onChange={e => setDetails(e.target.value)} className="w-full border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white" placeholder="Optional details..." />
                </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
             <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
               <Calculator className="w-5 h-5" />
               <span className="text-sm font-medium">Total Value:</span>
             </div>
             {type === 'BILL' ? (
                  <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">${billTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
             ) : (
                 <div className="flex items-center gap-2">
                     <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">$</span>
                     <input required type="number" min="0.01" step="0.01" value={amount} onChange={e => setAmount(Number(e.target.value))} className="w-32 border-b-2 border-emerald-500 text-right text-xl font-bold text-emerald-600 dark:text-emerald-400 outline-none bg-transparent" placeholder="0.00" />
                 </div>
             )}
          </div>

          <button type="submit" className={`w-full py-3 rounded-lg text-white font-bold shadow-lg transition-transform active:scale-[0.98] ${type === 'BILL' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-500 hover:bg-emerald-600'}`}>
             {type === 'BILL' ? 'Record Purchase' : 'Record Payment'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SupplierTransactionModal;