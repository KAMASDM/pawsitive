import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, RefreshCw } from 'lucide-react';
import { PetAvatar } from './AppUI';
import '../../styles/redesign.css';

export function FilterChips({ label, options, value, onChange }) {
  return <div className="feature-chips" role="group" aria-label={label}>{options.map(option => <button type="button" key={option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}</div>;
}

export function PetSwitcher({ pets, value, onChange, all = false, add = false }) {
  return <div className="feature-pets" role="group" aria-label="Choose a pet">
    {all && <button type="button" aria-pressed={!value} onClick={() => onChange('')}><PetAvatar pet={{}} /><span>All pets</span></button>}
    {pets.map(pet => <button type="button" key={pet.id} aria-label={`Choose ${pet.name}`} aria-pressed={pet.id === value} onClick={() => onChange(pet.id)}><PetAvatar pet={pet} /><span>{pet.name}<small>{pet.type || 'Your companion'}</small></span></button>)}
    {add && <Link to="/my-pets?picker=true&add=1" className="feature-add-pet"><Plus size={24} /><span>Add pet</span></Link>}
  </div>;
}

export function FeatureLinks({ items, label = 'Quick actions' }) {
  return <nav className="feature-links" aria-label={label}>{items.map(({ to, icon: Icon, title, detail, tone = 'lavender' }) => <Link key={to} to={to} className={`feature-link feature-tone-${tone}`}><span><Icon size={25} aria-hidden="true" /></span><strong>{title}</strong>{detail && <small>{detail}</small>}<ArrowRight size={17} className="feature-link-arrow" aria-hidden="true" /></Link>)}</nav>;
}

export function RetryNotice({ children, onRetry }) {
  return <div role="alert" className="app-notice app-notice-error feature-retry"><p>{children}</p>{onRetry && <button type="button" onClick={onRetry} className="app-text-button"><RefreshCw size={16} />Try again</button>}</div>;
}
