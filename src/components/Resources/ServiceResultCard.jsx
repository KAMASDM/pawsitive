import React, { useEffect, useId, useState } from 'react';
import { ArrowUpRight, MapPin, Star } from 'lucide-react';
import './ServiceResultCard.css';

export default function ServiceResultCard({ place, onSelect, category = 'Pet services', icon: Icon = MapPin, interactive = false }) {
  const titleId = useId();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [place.photoUrl]);
  const Container = interactive ? 'button' : 'article';
  const Title = interactive ? 'h3' : 'h2';
  const open = place.opening_hours?.open_now;
  return <Container className={`service-result-card ${interactive ? 'is-interactive' : ''}`} {...(interactive ? { type: 'button', onClick: () => onSelect(place) } : {})}>
    <div className="service-result-image">{place.photoUrl && !failed ? <img src={place.photoUrl} alt="" loading="lazy" onError={() => setFailed(true)} /> : <Icon size={32} aria-hidden="true" />}<span className="service-result-category">{category}</span><span className="service-result-arrow" aria-hidden="true"><ArrowUpRight size={16} /></span></div>
    <div className="service-result-content">
      <Title id={titleId} title={place.name}>{place.name}</Title>
      <div className="service-result-meta">
        {Number.isFinite(place.rating) && <p className="service-result-rating" aria-label={`${place.rating} out of 5${Number.isFinite(place.user_ratings_total) ? ` from ${place.user_ratings_total} Google reviews` : ''}`}><Star size={12} aria-hidden="true" /><strong>{place.rating}</strong>{Number.isFinite(place.user_ratings_total) && <span>({place.user_ratings_total})</span>}</p>}
        {typeof open === 'boolean' && <span className={`service-result-status ${open ? 'is-open' : ''}`}><i aria-hidden="true" />{open ? 'Open' : 'Closed'}</span>}
      </div>
    </div>
    {!interactive && <button type="button" className="service-result-hit-area" aria-label="View place" aria-describedby={titleId} title={`View ${place.name}`} onClick={() => onSelect(place)} />}
  </Container>;
}
