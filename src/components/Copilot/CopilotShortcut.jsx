import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { auth } from '../../firebase';
import './CopilotShortcut.css';

export default function CopilotShortcut() {
  const { pathname, search, hash } = useLocation();
  const [user, setUser] = useState(auth.currentUser);
  useEffect(() => auth.onAuthStateChanged(setUser), []);
  if (!user || ['/', '/login', '/onboarding', '/copilot'].includes(pathname) || /^\/(found|week|invite)\//.test(pathname)) return null;
  return <Link className="copilot-shortcut" to="/copilot" state={{ aiReturnTo: pathname + search + hash }} aria-label="Ask Pawppy AI" title="Ask Pawppy AI"><Sparkles size={23} aria-hidden="true" /><span>Ask Pawppy<small>AI assistant</small></span></Link>;
}
