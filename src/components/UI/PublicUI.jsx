import React, { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CircleAlert, LoaderCircle, PawPrint } from 'lucide-react';
import './PublicUI.css';

export function PawppyBrand({ to = '/', className = '' }) {
  return <Link className={`public-brand ${className}`} to={to} aria-label="Pawppy home">
    <span><PawPrint size={27} aria-hidden="true" strokeWidth={2.2} /></span>Pawppy
  </Link>;
}

export function PublicButton({ to, children, variant = 'primary', arrow = true, busy = false, className = '', ...props }) {
  const Component = to ? Link : 'button';
  return <Component {...(to ? { to } : { type: 'button' })} {...props}
    className={`public-button public-button-${variant} ${className}`} aria-busy={busy || undefined}>
    {busy && <LoaderCircle size={19} className="public-spinner" aria-hidden="true" />}
    {children}{arrow && !busy && <ArrowRight size={19} aria-hidden="true" />}
  </Component>;
}

export function AuthField({ label, icon: Icon, trailing, hint, ...props }) {
  const id = useId();
  return <div className="auth-field">
    <label htmlFor={id}>{label}</label>
    <div className="auth-input-wrap">{Icon && <Icon size={19} aria-hidden="true" />}
      <input id={id} {...props} aria-describedby={hint ? `${id}-hint` : undefined} />{trailing}
    </div>
    {hint && <p id={`${id}-hint`} className="auth-field-hint">{hint}</p>}
  </div>;
}

export function PublicNotice({ children, error = false }) {
  if (!children) return null;
  const Icon = error ? CircleAlert : CheckCircle2;
  return <div className={`public-notice${error ? ' public-notice-error' : ''}`} role={error ? 'alert' : 'status'}>
    <Icon size={19} aria-hidden="true" /><p>{children}</p>
  </div>;
}
