import { useState, useEffect, useCallback } from 'react';
import { type User } from 'firebase/auth';
import { HardDrive, Upload, Trash2, FileText, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { initGoogleAuth, googleSignIn, logoutGoogle } from '../utils/googleDriveAuth';
import type { Order, Product } from '../types';
import { formatBDT } from '../utils/commerce';

interface GoogleDriveManagerProps {
  orders: Order[];
  products: Product[];
  adminName: string;
}

interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
}

export function GoogleDriveManager({ orders, products, adminName }: GoogleDriveManagerProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const fetchDriveFiles = useCallback(async (accessToken: string) => {
    setLoadingFiles(true);
    setError('');
    try {
      const res = await fetch(
        'https://www.googleapis.com/drive/v3/files?pageSize=30&fields=files(id,name,mimeType,size,modifiedTime)&orderBy=modifiedTime desc',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (res.status === 401) {
        setNeedsAuth(true);
        setToken(null);
        return;
      }
      if (!res.ok) {
        throw new Error('গুগল ড্রাইভ ফাইল তালিকা লোড করতে ব্যর্থ হয়েছে।');
      }
      const data = await res.json();
      setFiles(data.files || []);
    } catch (err: any) {
      setError(err?.message || 'গুগল ড্রাইভ ডেটা আনতে সমস্যা হয়েছে।');
    } finally {
      setLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    if (token && !needsAuth) {
      void fetchDriveFiles(token);
    }
  }, [token, needsAuth, fetchDriveFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await fetchDriveFiles(result.accessToken);
    } catch (err: any) {
      setAuthNotice('লগইন বাতিল বা ব্লক হয়েছে। পপ-আপ (Pop-up) অ্যালাউ করে আবার চেষ্টা করুন।');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleUploadBackup = async () => {
    if (!token) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const backupPayload = {
        storeName: '★G E N"Z TODAY★',
        exportedAt: new Date().toISOString(),
        exportedBy: adminName,
        totalOrders: orders.length,
        totalProducts: products.length,
        orders,
        products,
      };

      const metadata = {
        name: `genz-today-backup-${new Date().toISOString().slice(0, 10)}.json`,
        mimeType: 'application/json',
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' }));

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      if (!res.ok) {
        throw new Error('গুগল ড্রাইভে ব্যাকআপ ফাইল আপলোড করা যায়নি।');
      }

      setNotice('★G E N"Z TODAY★ স্টোর ব্যাকআপ সফলভাবে গুগল ড্রাইভে সেভ হয়েছে!');
      await fetchDriveFiles(token);
    } catch (err: any) {
      setError(err?.message || 'আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setUploading(false);
    }
  };

  // MANDATORY: Explicit user confirmation dialog before destructive operation (deleting file)
  const handleDeleteFile = async (file: DriveFileItem) => {
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিতভাবে "${file.name}" গুগল ড্রাইভ থেকে মুছে ফেলতে চান? এই কাজটি আর ফেরানো যাবে না।`
    );
    if (!confirmed || !token) return;

    setError('');
    setNotice('');
    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('ফাইলটি মুছে ফেলা যায়নি।');
      }

      setNotice(`"${file.name}" সফলভাবে মুছে ফেলা হয়েছে।`);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
    } catch (err: any) {
      setError(err?.message || 'ফাইল ডিলিট করা যায়নি।');
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="w-6 h-6 animate-spin text-[#BE123C]" />
      </div>
    );
  }

  // Signed-out state complying with workspace integration guidelines
  if (needsAuth) {
    return (
      <div className="max-w-xl mx-auto my-8 p-8 rounded-2xl bg-white border border-[#F3D5DC] shadow-sm text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center mx-auto mb-4">
          <HardDrive className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#1F1218] mb-2">
          গুগল ড্রাইভ ক্লাউড ব্যাকআপ ও ফাইল ম্যানেজমেন্ট
        </h2>
        <p className="text-xs text-[#6B525C] leading-relaxed mb-6 max-w-md mx-auto">
          ★G EN&quot;Z TODAY★ স্টোরের সকল অর্ডার, কাস্টমার এবং পণ্য তালিকা নিরাপদে আপনার গুগল ড্রাইভে ব্যাকআপ রাখতে এবং ড্রাইভ ফাইল ব্রাউজ করতে Google Workspace এর সাথে যুক্ত হন।
        </p>

        {authNotice && (
          <div className="mb-4 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626]">
            {authNotice}
          </div>
        )}

        {/* Official Google Sign-In Button */}
        <button
          type="button"
          onClick={() => void handleLogin()}
          disabled={isLoggingIn}
          className="gsi-material-button relative inline-flex items-center justify-center px-5 py-3 rounded-xl border border-[#dadce0] bg-white text-[#3c4043] font-medium text-sm shadow-sm hover:bg-[#f8f9fa] transition-all duration-200 disabled:opacity-60 mx-auto cursor-pointer"
        >
          <div className="gsi-material-button-icon mr-3 flex items-center">
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              <path fill="none" d="M0 0h48v48H0z"></path>
            </svg>
          </div>
          <span className="gsi-material-button-contents">Sign in with Google</span>
        </button>

        <p className="text-[11px] text-[#8B6A76] mt-4">
          অনুমতি সাপেক্ষে কেবল এই অ্যাপের ফাইলগুলোতে প্রবেশাধিকার থাকবে।
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white border border-[#F3D5DC] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center font-bold">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1F1218]">গুগল ড্রাইভ ব্যাকআপ ও স্টোরেজ</h2>
            <p className="text-xs text-[#6B525C]">সংযুক্ত অ্যাকাউন্ট: {user?.email || 'অ্যাডমিন'}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleUploadBackup()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white text-xs font-semibold hover:brightness-105 disabled:opacity-60"
          >
            <Upload className={`w-3.5 h-3.5 ${uploading ? 'animate-bounce' : ''}`} />
            <span>{uploading ? 'আপলোড হচ্ছে...' : 'স্টোর ব্যাকআপ ড্রাইভে পাঠান'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void logoutGoogle();
              setNeedsAuth(true);
            }}
            className="px-3.5 py-2.5 rounded-lg border border-[#F3D5DC] text-xs font-semibold text-[#5A3E49] hover:bg-[#FFF1F2]"
          >
            লগআউট
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534]">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#DC2626]">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {/* Files List */}
      <div className="rounded-xl bg-white border border-[#F3D5DC] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3D5DC] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#1F1218]">আপনার গুগল ড্রাইভ ফাইলসমূহ</h3>
          <button
            type="button"
            onClick={() => token && void fetchDriveFiles(token)}
            className="inline-flex items-center gap-1 text-xs text-[#BE123C] font-semibold hover:underline"
          >
            <RefreshCw className={`w-3 h-3 ${loadingFiles ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>

        {loadingFiles ? (
          <div className="py-12 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 animate-spin text-[#BE123C]" />
          </div>
        ) : files.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6B525C]">
            ড্রাইভে কোনো ফাইল পাওয়া যায়নি। উপরে ব্যাকআপ বাটন ব্যবহার করে নতুন ব্যাকআপ তৈরি করুন।
          </div>
        ) : (
          <div className="divide-y divide-[#FCE7EC]">
            {files.map((file) => (
              <div key={file.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-[#FFFBFB] gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#FFF5F7] text-[#BE123C] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1F1218] truncate">{file.name}</p>
                    <p className="text-[10px] text-[#8B6A76]">
                      {file.modifiedTime ? new Date(file.modifiedTime).toLocaleString('bn-BD') : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDeleteFile(file)}
                    className="p-1.5 rounded-lg text-[#9A7B86] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                    title="ড্রাইভ থেকে মুছুন"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
