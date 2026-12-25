import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const QUIET_EASE = 'power3.out';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export { gsap, ScrollTrigger, useGSAP };
