import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();
const html = document.documentElement;

// Hero entrance + scroll reveals: only when motion is allowed. With reduced motion everything is visible from the start.
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.6 } });
  // The headline ([data-linea]) animates in CSS (global.css) so the LCP never waits for this script.
  tl.fromTo('[data-hero-item]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 })
    // Plates slide onto the bar from each side: "loading the bar".
    .fromTo('[data-disco="izq"]', { x: -60, autoAlpha: 0 }, { x: 0, autoAlpha: 1 }, '<0.1')
    .fromTo('[data-disco="der"]', { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1 }, '<');

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07, overwrite: true }),
  });

  return () => html.classList.remove('motion');
});

// Floating WhatsApp button stays out of the way while the hero's own WhatsApp button is on screen.
mm.add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, (ctx) => {
  const boton = document.querySelector('[data-wa-flotante]');
  const heroCta = document.querySelector('#hero-cta');
  if (!boton) return;
  // Pages without a hero CTA (e.g. /inscripcion) show the button right away; CSS hides it until this runs.
  if (!heroCta) return void gsap.set(boton, { autoAlpha: 1 });
  const d = ctx.conditions?.reduce ? 0 : 0.2;
  gsap.set(boton, { autoAlpha: 0, scale: 0.9 });
  ScrollTrigger.create({
    trigger: heroCta,
    start: 'bottom top',
    onEnter: () => gsap.to(boton, { autoAlpha: 1, scale: 1, duration: d, ease: 'power3.out', overwrite: true }),
    onLeaveBack: () => gsap.to(boton, { autoAlpha: 0, scale: 0.9, duration: d * 0.75, ease: 'power3.out', overwrite: true }),
  });
});

// CTA micro-interactions: lift on hover (real pointers only), press-down on tap/click. Retargetable tweens, so fast repeats never jump.
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ctas = gsap.utils.toArray<HTMLElement>('[data-cta]');
  const off: (() => void)[] = [];
  for (const el of ctas) {
    const flotante = el.hasAttribute('data-wa-flotante');
    const lift = (y: number) => () => gsap.to(el, { y: flotante ? 0 : y, scale: flotante && y ? 1.06 : 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
    const press = () => gsap.to(el, { scale: 0.97, duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
    const release = () => gsap.to(el, { scale: 1, duration: 0.16, ease: 'power2.out', overwrite: 'auto' });
    const handlers: [string, EventListener][] = [['pointerdown', press], ['pointerup', release], ['pointercancel', release]];
    if (hover) handlers.push(['pointerenter', lift(-2)], ['pointerleave', lift(0)]);
    handlers.forEach(([ev, fn]) => el.addEventListener(ev, fn));
    off.push(() => handlers.forEach(([ev, fn]) => el.removeEventListener(ev, fn)));
  }
  return () => off.forEach((f) => f());
});
