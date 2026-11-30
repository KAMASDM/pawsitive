import React from 'react';
import { BookOpen, Cat, Dog, Heart, Sparkles, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../UI/AppUI';
import { FeatureLinks } from '../UI/FeatureUI';
export default function Learn() {
  return <div className="app-page"><PageHeader eyebrow="For curious pets and their people" title="Learn together" description="Make a little more sense of life with your pet." />
    <div className="native-learning-intro"><section className="native-learning-tile"><Dog size={40} aria-hidden="true" /><div><h2>A little more dog joy.</h2><p>Sniffing adventures, familiar games and moments at their own pace.</p><Link to="/learn/activities?species=dog" className="app-text-button">Explore dog activities</Link></div></section><section className="native-learning-tile"><Cat size={40} aria-hidden="true" /><div><h2>Made for curious cats.</h2><p>Play, climbing and quiet company. Let your cat choose the moment.</p><Link to="/learn/activities?species=cat" className="app-text-button">Explore cat activities</Link></div></section></div>
    <FeatureLinks items={[{ to: '/learn/activities', icon: Heart, title: 'Activities for your pet', detail: 'Simple ideas, with a little room to play', tone: 'coral' }, { to: '/quiz', icon: Sparkles, title: 'Pet quizzes', detail: 'Try the current quiz and review your results' }, { to: '/faq', icon: BookOpen, title: 'Pawppy help & guides', detail: 'Using care, reminders, sharing and account features', tone: 'green' }, { to: '/care', icon: Stethoscope, title: 'Prepare for your vet', detail: 'Bring your own pet’s important details together', tone: 'coral' }, { to: '/copilot', icon: Heart, title: 'Ask a general care question', detail: 'Optional AI beta · review before using' }]} />
    <section className="app-panel"><h2 className="app-section-title">Care advice you can trust</h2><p className="app-page-description">Quizzes and shared stories are for learning. AI answers are drafts, not diagnoses or prescriptions. For advice about your pet’s health, contact your veterinarian.</p><Link className="app-text-button" to="/resource">Find veterinary services</Link></section>
  </div>;
}
