import React, { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { 
  Mail, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ShieldCheck,
  Zap,
  Settings,
  Clock
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export function EmailAccounts() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAccount, setNewAccount] = useState({ email: '', provider: 'gmail' });

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'emailAccounts'),
      where('uid', '==', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAccounts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    // OAuth Message Listener
    const handleOAuthMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_SUCCESS' && auth.currentUser) {
        const { provider, email, tokens } = event.data;
        
        try {
          await addDoc(collection(db, 'emailAccounts'), {
            email,
            provider,
            uid: auth.currentUser.uid,
            status: 'active',
            dailyUsage: 0,
            dailyLimit: 150,
            createdAt: serverTimestamp(),
            tokens: tokens
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'emailAccounts');
        }
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => {
      unsubscribe();
      window.removeEventListener('message', handleOAuthMessage);
    };
  }, []);

  const handleConnectOAuth = async (provider: string) => {
    try {
      const response = await fetch(`/api/auth/${provider}/url`);
      const { url } = await response.json();
      window.open(url, 'oauth_popup', 'width=600,height=700');
    } catch (error) {
      console.error('Failed to get OAuth URL:', error);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    if (newAccount.provider === 'gmail' || newAccount.provider === 'outlook') {
      handleConnectOAuth(newAccount.provider);
      setShowAddModal(false);
      return;
    }
    
    try {
      await addDoc(collection(db, 'emailAccounts'), {
        ...newAccount,
        uid: auth.currentUser.uid,
        status: 'active',
        dailyUsage: 0,
        dailyLimit: 150,
        createdAt: serverTimestamp(),
      });
      setNewAccount({ email: '', provider: 'gmail' });
      setShowAddModal(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'emailAccounts');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'emailAccounts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'emailAccounts');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 font-sans tracking-tight">Email Accounts</h1>
          <p className="text-stone-500 font-sans">Connect and manage your sending engines.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="px-6 py-2.5 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Connect Account
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Connected Accounts</h2>
              <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">{accounts.length} Accounts</span>
            </div>
            <div className="divide-y divide-stone-100">
              {loading ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-stone-300 mx-auto" />
                </div>
              ) : accounts.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Mail className="w-6 h-6 text-stone-300" />
                  </div>
                  <p className="text-stone-500 mb-4">No accounts connected yet.</p>
                  <button 
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-medium"
                  >
                    <Plus className="w-4 h-4" /> Connect your first account
                  </button>
                </div>
              ) : (
                accounts.map((acc) => (
                  <div key={acc.id} className="p-6 flex items-center justify-between hover:bg-stone-50 transition-colors group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center">
                        <Mail className="w-6 h-6 text-stone-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-stone-900">{acc.email}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest px-2 py-0.5 bg-stone-100 rounded-md">{acc.provider}</span>
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            <span className="text-xs font-medium text-stone-600">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="text-right">
                        <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Today's Usage</p>
                        <p className="text-sm font-semibold text-stone-900">{acc.dailyUsage} / {acc.dailyLimit}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="p-2 text-stone-300 hover:text-stone-900 hover:bg-stone-100 rounded-xl transition-all">
                          <Settings className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteAccount(acc.id)}
                          className="p-2 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-stone-900 rounded-3xl p-8 text-white space-y-6">
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">Reputation Protection</h3>
              <p className="text-stone-400 text-sm leading-relaxed">
                We automatically throttle your sending to mimic human behavior. This keeps your accounts healthy and ensures high deliverability.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white/10 rounded-lg flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-stone-300" />
                </div>
                <span className="text-sm text-stone-300">Daily throttling</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white/10 rounded-lg flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5 text-stone-300" />
                </div>
                <span className="text-sm text-stone-300">Custom sending windows</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-white/10 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-3.5 h-3.5 text-stone-300" />
                </div>
                <span className="text-sm text-stone-300">Spam filter avoidance</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-xl w-full max-w-md p-8"
          >
            <h2 className="text-2xl font-semibold text-stone-900 mb-6 font-sans">Connect Account</h2>
            <form onSubmit={handleAddAccount} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Email Provider</label>
                <div className="grid grid-cols-3 gap-3">
                  {['gmail', 'outlook', 'smtp'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewAccount({ ...newAccount, provider: p })}
                      className={cn(
                        "py-3 border rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                        newAccount.provider === p 
                          ? "bg-stone-900 text-white border-stone-900 shadow-md" 
                          : "bg-white text-stone-500 border-stone-200 hover:border-stone-400"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Email Address</label>
                <input 
                  required
                  type="email" 
                  value={newAccount.email}
                  onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                  className="w-full p-4 bg-stone-50 border-stone-200 rounded-2xl focus:ring-stone-900"
                  placeholder="name@company.com"
                />
              </div>
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-stone-400 mt-0.5" />
                <p className="text-xs text-stone-500 leading-relaxed">
                  For Gmail and Outlook, we use official APIs. For SMTP, you'll need to provide your server credentials in the next step.
                </p>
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
                  Connect
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
