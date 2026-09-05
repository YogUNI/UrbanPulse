import React, { useEffect, useRef } from 'react';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import GlobeLib from 'globe.gl';

const CITY_ARCS = [
  { startLat: -6.2088,  startLng: 106.8456, endLat: -7.2575,  endLng: 112.7521, color: '#38bdf8' },
  { startLat: -7.2575,  startLng: 112.7521, endLat: -8.6705,  endLng: 115.2126, color: '#22d3ee' },
  { startLat: -8.6705,  startLng: 115.2126, endLat: -3.3194,  endLng: 114.5906, color: '#06b6d4' },
  { startLat: -3.3194,  startLng: 114.5906, endLat: -0.5022,  endLng: 117.1536, color: '#0ea5e9' },
  { startLat: -0.5022,  startLng: 117.1536, endLat:  1.4748,  endLng: 124.8421, color: '#38bdf8' },
  { startLat:  1.4748,  startLng: 124.8421, endLat: -2.5489,  endLng: 140.7172, color: '#22d3ee' },
  { startLat: -6.2088,  startLng: 106.8456, endLat:  3.5952,  endLng: 98.6722,  color: '#0ea5e9' },
  { startLat:  3.5952,  startLng: 98.6722,  endLat: -5.1477,  endLng: 119.4327, color: '#06b6d4' },
  { startLat: -5.1477,  startLng: 119.4327, endLat: -2.5489,  endLng: 140.7172, color: '#38bdf8' },
];

const CITY_RINGS = [
  { lat: -6.2088,  lng: 106.8456, maxR: 2.5, propagationSpeed: 2, repeatPeriod: 700 },
  { lat: -7.2575,  lng: 112.7521, maxR: 1.8, propagationSpeed: 2, repeatPeriod: 900 },
  { lat:  3.5952,  lng: 98.6722,  maxR: 1.6, propagationSpeed: 2, repeatPeriod: 1100 },
  { lat: -5.1477,  lng: 119.4327, maxR: 1.5, propagationSpeed: 2, repeatPeriod: 1300 },
  { lat: -8.6705,  lng: 115.2126, maxR: 1.4, propagationSpeed: 2, repeatPeriod: 800 },
  { lat: -2.5489,  lng: 140.7172, maxR: 1.3, propagationSpeed: 2, repeatPeriod: 1500 },
];

export function LandingHeroGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Globe = GlobeLib as any;
    const globe = Globe()(el)
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
      .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
      .backgroundImageUrl('')
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.18)
      .arcsData(CITY_ARCS)
      .arcColor('color')
      .arcAltitude(0.22)
      .arcStroke(0.5)
      .arcDashLength(0.4)
      .arcDashGap(0.3)
      .arcDashAnimateTime(2000)
      .ringsData(CITY_RINGS)
      .ringColor(() => '#38bdf8')
      .ringMaxRadius('maxR')
      .ringPropagationSpeed('propagationSpeed')
      .ringRepeatPeriod('repeatPeriod')
      .width(el.clientWidth)
      .height(el.clientHeight);

    globe.controls().autoRotate = true;
    globe.controls().autoRotateSpeed = 0.4;
    globe.controls().enableZoom = false;
    globe.controls().enablePan = false;
    globe.controls().enableRotate = false;
    globe.pointOfView({ lat: -2, lng: 118, altitude: 2.1 }, 0);
    globeRef.current = globe;

    const onMouseMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      mouseRef.current = { x: (e.clientX - cx) / cx, y: (e.clientY - cy) / cy };
    };
    window.addEventListener('mousemove', onMouseMove);

    let lastX = 0;
    let lastY = 0;
    const animateParallax = () => {
      lastX += (mouseRef.current.x * 6 - lastX) * 0.04;
      lastY += (mouseRef.current.y * 4 - lastY) * 0.04;
      const scene = globe.scene();
      if (scene) {
        scene.rotation.x = lastY * 0.03;
        scene.rotation.y = lastX * 0.03;
      }
      rafRef.current = requestAnimationFrame(animateParallax);
    };
    rafRef.current = requestAnimationFrame(animateParallax);

    const ro = new ResizeObserver(() => {
      globe.width(el.clientWidth).height(el.clientHeight);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      ro.disconnect();
      (globe as unknown as { _destructor?: () => void })._destructor?.();
      el.innerHTML = '';
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full" />;
}
