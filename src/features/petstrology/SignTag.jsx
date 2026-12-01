import React from 'react';
import { petSign } from '../../domain/petstrology.mjs';
import './Petstrology.css';

// The text-presentation selector keeps zodiac symbols as glyphs that take our colour, not emoji.
export const signGlyph = sign => `${sign.glyph}︎`;

// A small star-sign tag for a pet. Renders nothing until the pet has a birthday.
export default function SignTag({ dateOfBirth, withName = false, className = '' }) {
  const sign = petSign(dateOfBirth);
  if (!sign) return null;
  return <span className={`petstro-tag ${className}`} title={`${sign.name} · ${sign.title}`}><span aria-hidden="true">{signGlyph(sign)}</span>{withName ? <span>{sign.name}</span> : <span className="sr-only">{sign.name}</span>}</span>;
}
