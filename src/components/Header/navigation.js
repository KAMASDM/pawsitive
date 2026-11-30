import { House, Heart, Users, Compass, UserRound } from 'lucide-react';
export const APP_TABS = [
  { label: 'Home', path: '/today', icon: House },
  { label: 'Care', path: '/care', icon: Heart },
  { label: 'Community', path: '/community', icon: Users },
  { label: 'Discover', path: '/discover', icon: Compass },
  { label: 'Profile', path: '/profile', icon: UserRound },
];
export function activeTab(pathname) {
  if (pathname === '/today' || pathname === '/home') return '/today';
  if (/^\/(care|my-pets|pet-details|copilot|reminders)(\/|$)/.test(pathname)) return '/care';
  if (pathname === '/family' || pathname.startsWith('/family/')) return '/care';
  if (pathname === '/community' || pathname.startsWith('/community/')) return '/community';
  if (/^\/(profile|settings|notifications|saved|onboarding)(\/|$)/.test(pathname)) return '/profile';
  if (/^\/(discover|community|learn|services|shop|store|products|cart|checkout|orders|quiz|challenge|resource|adopt-pets|nearby-mates|lost-and-found|place-tagging|activity)(\/|$)/.test(pathname)) return '/discover';
  return null;
}
