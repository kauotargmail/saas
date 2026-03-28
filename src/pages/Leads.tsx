import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  Mail, 
  Globe, 
  CheckCircle2,
  Sparkles,
  Loader2,
  Filter
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export function Leads() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLead, setNewLead] = useState({ email: '', firstName: '', lastName: '', companyName: '' });

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'leads'),
      where('uid', '==', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    try {
      await addDoc(collection(db, 'leads'), {
        ...newLead,
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        confidenceScore: Math.floor(Math.random() * 30) + 70, // Mock score
        enriched: true
      });
      setNewLead({ email: '', firstName: '', lastName: '', companyName: '' });
      setShowAddModal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'leads');
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'leads', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'leads');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 font-sans tracking-tight">Leads</h1>
          <p className="text-stone-500 font-sans">Manage your outreach contacts.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-6 py-2.5 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Lead
        </button>
      </header>

      <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input 
            type="text" 
            placeholder="Search leads by name, email or company..."
            className="w-full pl-11 pr-4 py-2.5 bg-transparent border-none focus:ring-0 text-sm"
          />
        </div>
        <button className="px-4 py-2.5 text-stone-600 hover:bg-stone-50 rounded-xl flex items-center gap-2 text-sm font-medium transition-colors">
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-100">
              <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Contact</th>
              <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Company</th>
              <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Confidence</th>
              <th className="px-6 py-4 text-[10px] font-bold text-stone-400 uppercase tracking-widest">Added</th>
              <th className="px-6 py-4 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-12 text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-stone-300 mx-auto" />
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-12 text-center text-stone-500">
                  No leads found. Start by adding your first contact.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-stone-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center text-stone-500 font-bold">
                        {lead.firstName?.[0]}{lead.lastName?.[0]}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{lead.firstName} {lead.lastName}</p>
                        <p className="text-xs text-stone-500">{lead.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-stone-300" />
                      <span className="text-sm font-medium text-stone-700">{lead.companyName || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded-lg text-[10px] font-bold uppercase tracking-wider w-fit">
                      <CheckCircle2 className="w-3 h-3" /> {lead.confidenceScore}%
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">
                    {lead.createdAt?.toDate().toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleDeleteLead(lead.id)}
                      className="p-2 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8"
          >
            <h2 className="text-2xl font-semibold text-stone-900 mb-6 font-sans">Add New Lead</h2>
            <form onSubmit={handleAddLead} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">First Name</label>
                  <input 
                    required
                    type="text" 
                    value={newLead.firstName}
                    onChange={(e) => setNewLead({ ...newLead, firstName: e.target.value })}
                    className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl focus:ring-stone-900"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Last Name</label>
                  <input 
                    required
                    type="text" 
                    value={newLead.lastName}
                    onChange={(e) => setNewLead({ ...newLead, lastName: e.target.value })}
                    className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl focus:ring-stone-900"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Email Address</label>
                <input 
                  required
                  type="email" 
                  value={newLead.email}
                  onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl focus:ring-stone-900"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Company Name</label>
                <input 
                  type="text" 
                  value={newLead.companyName}
                  onChange={(e) => setNewLead({ ...newLead, companyName: e.target.value })}
                  className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl focus:ring-stone-900"
                />
              </div>
              <div className="flex items-center gap-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 text-sm font-medium text-stone-600 hover:bg-stone-50 rounded-xl"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-3 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors shadow-sm"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
