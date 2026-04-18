import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import React, { useEffect, useState } from 'react'
import { auth, provider } from '../services/firebase';

const Navbar = () => {

  const [user , setUser] = useState(null);
  const [loading,setLoading] = useState(false);
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.displayName || "User")}&background=0f172a&color=ffffff`;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth , (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  } , []);

  const handleGoogleLogin = async () => {
    try{
      setLoading(true);
      await signInWithPopup(auth , provider);
    }catch(error){
      console.error("Google Sign-In Error: ", error);
      alert("Failed to sign in with Google. Please try again.");
    }finally{
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try{
      setLoading(true);
      await signOut(auth);
    }catch(error){
      console.error("Logout Error: ", error);
      alert("Failed to log out. Please try again.");
    }finally{
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-between px-6 py-5">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500" />
        <p className="text-white font-semibold tracking-wide">AI Mock Interview</p>
      </div>

      <div className="flex items-center gap-2 text-slate-300 text-sm">

        {!user ? (
          <button 
          onClick={handleGoogleLogin}
          disabled={loading}
          className="ml-4 rounded-md bg-gradient-to-r from-indigo-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white hover:from-indigo-600 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Please wait..." : "Login with Google"}
          </button>
        ):(
          <div className='flex items-center gap-2'>
            <img src={user.photoURL || fallbackAvatar} alt={user.displayName}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = fallbackAvatar;
            }}
            className='h-8 w-8 rounded-full border border-slate-700' />
            <span className='hidden md:block text-sm text-slate-200 max-w-[120px] truncate'>{user.displayName}</span>
            <button
            onClick={handleLogout}
            disabled={loading}
            className='rounded-xl px-3 py-2 text-sm font-medium bg-slate-500 hover:bg-slate-700 disabled:opacity-60'>Logout</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;