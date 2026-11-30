import { trackSignupCompletion } from "../../services/productAnalytics";
import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { auth, signInWithPopup, googleProvider, database } from "../../firebase";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification } from "firebase/auth";
import { ref, get, set } from "firebase/database";
import { sendWelcomeEmail } from "../../services/notificationService";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Heart, LockKeyhole, Mail, PawPrint, ShieldCheck, UserRound, Users } from "lucide-react";
import { FaGoogle } from "react-icons/fa";
import { AuthField, PawppyBrand, PublicButton, PublicNotice } from "../UI/PublicUI";
import { authDestination, authErrorMessage, authUrl } from "./authNavigation.mjs";
import heroImage from "../../assets/landing/pawppy-companions-v2.webp";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const source = new URLSearchParams(window.location.search).get('source');
    if (['safety', 'week', 'family'].includes(source)) {
      try { sessionStorage.setItem('pawppy_share_source', JSON.stringify({ source, at: Date.now() })); } catch { /* Joining still works. */ }
    }
  }, []);
  const destination = authDestination(location.search, window.location.origin);
  const [isLogin, setIsLogin] = useState(new URLSearchParams(window.location.search).get('signup') !== '1');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => { window.removeEventListener('online', updateOnline); window.removeEventListener('offline', updateOnline); };
  }, []);
  useEffect(() => setIsLogin(new URLSearchParams(location.search).get('signup') !== '1'), [location.search]);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [savedPassword, setSavedPassword] = useState(""); // Store password temporarily for resend
  const isShowingVerification = useRef(false); // Use ref for immediate updates

  const createUserProfile = async (user, displayName) => {
    const userRef = ref(database, `users/${user.uid}`);
    const snapshot = await get(userRef);

    if (!snapshot.exists()) {
      const userData = {
        uid: user.uid,
        displayName: displayName || user.displayName || user.email?.split('@')[0],
        email: user.email,
        photoURL: user.photoURL || null,
        phoneNumber: '',
        city: '',
        country: '',
        dateOfBirth: '',
        createdAt: Date.now(),
        isNewUser: true, // Flag for showing tour
        onboarding: { version: 1, status: 'new' },
        hasCompletedTour: false,
        notificationPreferences: {
          email: {
            matingRequests: true,
            adoptionInquiries: true,
            messages: true,
            vaccinations: true,
            nearbyMates: true,
          },
          push: {
            matingRequests: true,
            adoptionInquiries: true,
            messages: true,
            vaccinations: true,
            nearbyMates: true,
          },
        },
      };

      await set(userRef, { ...userData, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' });
      try {
        window.oaiq?.("measure", "registration_completed", { type: "customer_action" }, {
          event_id: `registration_${user.uid}`,
        });
      } catch (error) {
        console.warn('Registration conversion tracking failed:', error);
      }
      try { sessionStorage.setItem('pawppy_signup_pending', user.uid); } catch { /* Measurement storage must not block signup. */ }
      trackSignupCompletion(user.uid);


      // Send welcome email
      sendWelcomeEmail({
        uid: user.uid,
        displayName: userData.displayName,
        email: user.email,
        photoURL: userData.photoURL,
      }).catch(err => console.error('Failed to send welcome email:', err));

      return true; // New user
    }
    return false; // Existing user
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    isShowingVerification.current = true;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await createUserProfile(result.user);


      // Navigate to pet-first landing after login
      navigate(destination);
    } catch (error) {
      isShowingVerification.current = false;
      setError(authErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);

      // Check if email is verified
      if (!result.user.emailVerified) {
        // Save credentials and show verification pending screen
        const userEmail = email;
        const userPassword = password;

        setVerificationEmail(userEmail);
        setSavedPassword(userPassword);
        setEmail("");
        setPassword("");

        // Sign out the user
        await auth.signOut();

        // Set ref and state to show verification message
        isShowingVerification.current = true;
        setShowVerificationMessage(true);
        setLoading(false);
        return;
      }


      navigate(destination);
    } catch (error) {
      console.error("Error during email sign in:", error);
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        setError("Invalid email or password");
      } else if (error.code === 'auth/invalid-email') {
        setError("Invalid email address");
      } else {
        setError(authErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!name.trim()) {
      setError("Please enter your name");
      setLoading(false);
      return;
    }

    // Set ref IMMEDIATELY to block auth state redirect
    isShowingVerification.current = true;

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);

      // Send email verification
      await sendEmailVerification(result.user);



      // Save credentials before clearing
      const userEmail = email;
      const userPassword = password;

      // Create user profile (but they won't be able to access it until verified)
      await createUserProfile(result.user, name);

      // Sign out the user IMMEDIATELY
      await auth.signOut();

      // NOW set the UI states
      setVerificationEmail(userEmail);
      setSavedPassword(userPassword);
      setShowVerificationMessage(true);
      setEmail("");
      setPassword("");
      setName("");

    } catch (error) {
      // Reset ref on error
      isShowingVerification.current = false;

      console.error("Error during email sign up:", error);
      if (error.code === 'auth/email-already-in-use') {
        setError("Email already in use. Please login instead.");
      } else if (error.code === 'auth/weak-password') {
        setError("Password should be at least 6 characters");
      } else if (error.code === 'auth/invalid-email') {
        setError("Invalid email address");
      } else {
        setError(authErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      // Sign in temporarily to resend verification
      const result = await signInWithEmailAndPassword(auth, verificationEmail, savedPassword);
      if (!result.user.emailVerified) {
        await sendEmailVerification(result.user);
        setSuccessMessage("Verification email sent! Please check your inbox.");

      } else {
        setSuccessMessage("Email already verified! You can now sign in.");
        setTimeout(() => {
          isShowingVerification.current = false; // Reset ref
          setShowVerificationMessage(false);
          setIsLogin(true);
          setSavedPassword("");
        }, 2000);
      }
      await auth.signOut();
    } catch (error) {
      setError("Failed to resend verification email. Please try signing up again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMessage("Password reset email sent! Check your inbox.");

    } catch (error) {
      console.error("Error sending reset email:", error);
      if (error.code === 'auth/user-not-found') {
        setError("No account found with this email");
      } else if (error.code === 'auth/invalid-email') {
        setError("Invalid email address");
      } else {
        setError(authErrorMessage(error));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {

      // Check ref instead of state to avoid race condition
      if (user && !isShowingVerification.current && (user.emailVerified || !user.providerData.some(provider => provider.providerId === 'password'))) {
        navigate(destination);
      }
    });

    return unsubscribe;
  }, [navigate, destination]);

  const changeMode = (login) => {
    setIsLogin(login);
    setShowPassword(false);
    setError('');
    setSuccessMessage('');
    navigate(authUrl(location.search, !login), { replace: true });
  };
  const backToLogin = () => {
    isShowingVerification.current = false;
    setShowVerificationMessage(false);
    setShowForgotPassword(false);
    setSavedPassword('');
    setVerificationEmail('');
    changeMode(true);
  };

  return <div className="auth-page public-surface">
    <header className="auth-header"><PawppyBrand /><Link to="/" className="auth-back-home"><ArrowLeft size={16} aria-hidden="true" />Back to Pawppy</Link></header>
    <div className="auth-layout">
      <aside className="auth-story" aria-label="Life with Pawppy">
        <div className="auth-story-copy"><p className="auth-eyebrow"><PawPrint size={16} aria-hidden="true" /> FOR YOUR FAVOURITE LITTLE SOULS</p><h2>A happier everyday.<br /><span>Together.</span></h2><p>The routines, the records, the people who care.<br />One happy place for life with your pets.</p></div>
        <div className="auth-story-art"><img src={heroImage} width="1254" height="1254" alt="" /><Heart className="auth-art-heart" size={40} aria-hidden="true" /></div>
        <div className="auth-story-features"><span><Heart size={20} aria-hidden="true" />Care & records</span><span><Users size={20} aria-hidden="true" />Your care team</span><span><ShieldCheck size={20} aria-hidden="true" />You’re in control</span></div>
      </aside>
      <section className="auth-form-area" aria-labelledby="auth-title">
        <div className="auth-panel">
          {!online && <PublicNotice error>You’re offline. You can keep filling this in. Reconnect before continuing.</PublicNotice>}
          {showVerificationMessage ? <>
            <span className="auth-state-icon"><Mail size={30} aria-hidden="true" /></span>
            <p className="auth-eyebrow">YOUR ACCOUNT IS CREATED</p>
            <h1 id="auth-title">One little inbox check.</h1>
            <p className="auth-description">We’ve sent a verification link to <strong className="auth-email">{verificationEmail}</strong>. Verify your email to finish signing in.</p>
            <ol className="auth-next-steps"><li><span>1</span>Check your inbox and spam folder.</li><li><span>2</span>Open the verification link.</li><li><span>3</span>Come back here and sign in.</li></ol>
            <PublicNotice>{successMessage}</PublicNotice><PublicNotice error>{error}</PublicNotice>
            <div className="auth-state-actions"><PublicButton onClick={backToLogin} disabled={loading}>Back to Login</PublicButton><PublicButton variant="secondary" arrow={false} onClick={handleResendVerification} disabled={loading || !online} busy={loading}>{loading ? 'Sending…' : 'Resend Verification Email'}</PublicButton></div>
            <p className="auth-reassurance"><Check size={16} aria-hidden="true" />Add your pet after you sign in. No rush.</p>
          </> : showForgotPassword ? <>
            <button type="button" className="auth-text-button auth-back" disabled={loading} onClick={backToLogin}><ArrowLeft size={17} aria-hidden="true" />Back to login</button>
            <span className="auth-state-icon"><LockKeyhole size={28} aria-hidden="true" /></span>
            <h1 id="auth-title">Let’s get you back in.</h1>
            <p className="auth-description">Enter your account email and we’ll send you a password reset link.</p>
            <PublicNotice>{successMessage}</PublicNotice><PublicNotice error>{error}</PublicNotice>
            <form className="auth-form" onSubmit={handleForgotPassword} aria-busy={loading}>
              <AuthField label="Email Address" icon={Mail} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required disabled={loading} />
              <PublicButton type="submit" disabled={loading || !online} busy={loading} arrow={!loading}>{loading ? 'Sending…' : 'Send Reset Link'}</PublicButton>
            </form>
            {successMessage && <p className="auth-reassurance">Check your inbox and spam folder. You can return to sign in whenever you’re ready.</p>}
          </> : <>
            <p className="auth-eyebrow">{isLogin ? 'YOUR LITTLE WORLD AWAITS' : 'A LITTLE CARE STARTS HERE'}</p>
            <h1 id="auth-title">{isLogin ? 'Good to see you again.' : <>Welcome to your<br />pet’s happy place.</>}</h1>
            <p className="auth-description">{isLogin ? 'Sign in for a little less to remember, and more time together.' : 'Create your free account. Your first pet and their daily routine can come next.'}</p>
            <PublicNotice error>{error}</PublicNotice>
            <PublicButton className="auth-google" variant="secondary" arrow={false} onClick={handleGoogleLogin} disabled={loading || !online}><FaGoogle size={19} aria-hidden="true" />Continue with Google</PublicButton>
            <div className="auth-divider"><span>or continue with email</span></div>
            <form className="auth-form" onSubmit={isLogin ? handleEmailLogin : handleEmailSignup} aria-busy={loading}>
              <fieldset disabled={loading}>
                {!isLogin && <AuthField label="Full Name" icon={UserRound} type="text" autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required />}
                <AuthField label="Email Address" icon={Mail} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
                <AuthField label="Password" icon={LockKeyhole} type={showPassword ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={isLogin ? 'Your password' : 'Create a password'} required minLength={isLogin ? undefined : 6} hint={!isLogin ? 'At least 6 characters. Make it something only you know.' : undefined}
                  trailing={<button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(previous => !previous)}>{showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button>} />
                {isLogin && <button type="button" className="auth-text-button auth-forgot" onClick={() => { setError(''); setSuccessMessage(''); setShowForgotPassword(true); }}>Forgot password?</button>}
                {!isLogin && <p className="auth-legal">By creating an account, you agree to our <Link to="/terms-and-conditions" target="_blank" rel="noreferrer">Terms</Link>. Read our <Link to="/privacy-policy" target="_blank" rel="noreferrer">Privacy Policy</Link>, including optional product measurement.</p>}
                <PublicButton type="submit" disabled={loading || !online} busy={loading}>{loading ? 'Processing…' : isLogin ? 'Sign In' : 'Create Account'}</PublicButton>
              </fieldset>
            </form>
            <p className="auth-mode-switch">{isLogin ? 'New to Pawppy?' : 'Already have an account?'} <button type="button" className="auth-text-button" disabled={loading} onClick={() => changeMode(!isLogin)}>{isLogin ? 'Sign up' : 'Sign in'}</button></p>
            <p className="auth-reassurance"><ShieldCheck size={16} aria-hidden="true" />No pet setup or permissions needed to get started.</p>
            <div className="auth-vendor"><span>Here for your pet business?</span><Link to="/vendor/register">Register as a Vendor<ArrowRight size={15} aria-hidden="true" /></Link></div>
          </>}
        </div>
      </section>
    </div>
    <footer className="auth-footer"><span>A little care. A lot of love.</span><nav aria-label="Support and legal"><Link to="/contact-us">Help</Link><Link to="/privacy-policy">Privacy</Link><Link to="/terms-and-conditions">Terms</Link></nav></footer>
  </div>;
};
export default Login;
