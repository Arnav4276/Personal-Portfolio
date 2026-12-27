import { useEffect, useRef } from 'react';
import type { AccentTheme } from '../types/portfolio';

interface InterstellarBackgroundProps {
  reducedMotion: boolean;
  theme: AccentTheme;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  depth: number;
  opacity: number;
  phase: number;
  twinkleSpeed: number;
  driftX: number;
  driftY: number;
}

interface Nebula {
  x: number;
  y: number;
  radius: number;
  phase: number;
  drift: number;
  color: string;
  intensity: number;
}

interface Galaxy {
  x: number;
  y: number;
  radius: number;
  tilt: number;
  arms: number;
  samplesPerArm: number;
  angle: number;
  rotationSpeed: number;
  phase: number;
  coreColor: string;
  armColor: string;
}

interface ShootingStar {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  age: number;
  lifetime: number;
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function toRgb(hex: string) {
  const value = hex.replace('#', '');
  const normalized = value.length === 3
    ? value.split('').map((character) => character + character).join('')
    : value;
  const parsed = Number.parseInt(normalized, 16);
  return `${(parsed >> 16) & 255}, ${(parsed >> 8) & 255}, ${parsed & 255}`;
}

export function InterstellarBackground({ reducedMotion, theme }: InterstellarBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastFrameAt = 0;
    let nextShootingStarAt = 1800;
    const stars: Star[] = [];
    const shootingStars: ShootingStar[] = [];
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#cc0000';
    const accentRgb = toRgb(accent);
    const nebulae: Nebula[] = [
      { x: 0.74, y: 0.27, radius: 0, phase: 0.4, drift: 0.035, color: '105, 76, 180', intensity: 0.17 },
      { x: 0.2, y: 0.72, radius: 0, phase: 1.8, drift: 0.027, color: '159, 35, 89', intensity: 0.15 },
      { x: 0.47, y: 0.46, radius: 0, phase: 3.1, drift: 0.02, color: accentRgb, intensity: 0.13 },
      { x: 0.9, y: 0.8, radius: 0, phase: 4.6, drift: 0.024, color: '32, 105, 139', intensity: 0.13 },
      { x: 0.12, y: 0.2, radius: 0, phase: 5.2, drift: 0.018, color: '94, 47, 142', intensity: 0.1 },
    ];
    const galaxies: Galaxy[] = [
      {
        x: 0.78,
        y: 0.32,
        radius: 0,
        tilt: 0.42,
        arms: 3,
        samplesPerArm: 110,
        angle: 0.35,
        rotationSpeed: 0.018,
        phase: 0.8,
        coreColor: '255, 218, 180',
        armColor: '166, 153, 255',
      },
      {
        x: 0.2,
        y: 0.76,
        radius: 0,
        tilt: 0.55,
        arms: 2,
        samplesPerArm: 72,
        angle: 2.1,
        rotationSpeed: -0.024,
        phase: 3.7,
        coreColor: '255, 190, 160',
        armColor: '110, 183, 224',
      },
    ];

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const scale = Math.min(width, height);
      stars.length = 0;
      const starCount = Math.round(Math.min(420, Math.max(180, (width * height) / 1900)));
      for (let index = 0; index < starCount; index += 1) {
        const depth = randomBetween(0.35, 1.6);
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: randomBetween(0.35, 1.1) * Math.min(depth, 1.35),
          depth,
          opacity: randomBetween(0.28, 0.82),
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: randomBetween(0.35, 1.25),
          driftX: randomBetween(-5, 5) * depth,
          driftY: randomBetween(2, 8) * depth,
        });
      }

      nebulae.forEach((nebula, index) => {
        nebula.radius = scale * (index === 0 ? 0.58 : randomBetween(0.34, 0.54));
      });
      galaxies[0].radius = scale * 0.53;
      galaxies[1].radius = scale * 0.34;
    };

    const drawNebula = (nebula: Nebula, time: number) => {
      const x = width * nebula.x + Math.sin(time * nebula.drift + nebula.phase) * width * 0.035;
      const y = height * nebula.y + Math.cos(time * nebula.drift * 0.8 + nebula.phase) * height * 0.04;
      const radius = nebula.radius * (1 + Math.sin(time * 0.08 + nebula.phase) * 0.035);
      const cloud = context.createRadialGradient(x, y, radius * 0.015, x, y, radius);
      cloud.addColorStop(0, `rgba(${nebula.color}, ${nebula.intensity})`);
      cloud.addColorStop(0.38, `rgba(${nebula.color}, ${nebula.intensity * 0.55})`);
      cloud.addColorStop(1, `rgba(${nebula.color}, 0)`);
      context.fillStyle = cloud;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);

      const wispX = x + Math.sin(time * 0.045 + nebula.phase) * radius * 0.18;
      const wispY = y + Math.cos(time * 0.038 + nebula.phase) * radius * 0.15;
      const wisp = context.createRadialGradient(wispX, wispY, 0, wispX, wispY, radius * 0.56);
      wisp.addColorStop(0, `rgba(${nebula.color}, ${nebula.intensity * 0.6})`);
      wisp.addColorStop(1, `rgba(${nebula.color}, 0)`);
      context.fillStyle = wisp;
      context.fillRect(wispX - radius, wispY - radius, radius * 2, radius * 2);
    };

    const drawGalaxy = (galaxy: Galaxy, time: number, deltaTime: number) => {
      galaxy.angle += galaxy.rotationSpeed * deltaTime;
      const centerX = width * galaxy.x + Math.sin(time * 0.018 + galaxy.phase) * width * 0.012;
      const centerY = height * galaxy.y + Math.cos(time * 0.016 + galaxy.phase) * height * 0.015;

      context.save();
      context.translate(centerX, centerY);
      context.rotate(galaxy.angle);
      context.scale(1, galaxy.tilt);

      const halo = context.createRadialGradient(0, 0, galaxy.radius * 0.015, 0, 0, galaxy.radius);
      halo.addColorStop(0, `rgba(${galaxy.coreColor}, 0.27)`);
      halo.addColorStop(0.15, `rgba(${galaxy.armColor}, 0.13)`);
      halo.addColorStop(0.72, `rgba(${galaxy.armColor}, 0.04)`);
      halo.addColorStop(1, `rgba(${galaxy.armColor}, 0)`);
      context.fillStyle = halo;
      context.beginPath();
      context.ellipse(0, 0, galaxy.radius, galaxy.radius, 0, 0, Math.PI * 2);
      context.fill();

      for (let arm = 0; arm < galaxy.arms; arm += 1) {
        for (let sample = 0; sample < galaxy.samplesPerArm; sample += 1) {
          const progress = sample / galaxy.samplesPerArm;
          const distance = galaxy.radius * (0.12 + progress * 0.82);
          const angle = (arm / galaxy.arms) * Math.PI * 2 + progress * 5.6;
          const spread = Math.sin(sample * 2.31 + arm * 4.7) * galaxy.radius * 0.018;
          const x = Math.cos(angle) * distance + Math.cos(angle + Math.PI / 2) * spread;
          const y = Math.sin(angle) * distance + Math.sin(angle + Math.PI / 2) * spread;
          const opacity = (0.23 + (1 - progress) * 0.19) * (0.78 + Math.sin(sample * 1.73 + arm) * 0.22);
          const particleRadius = 0.55 + (1 - progress) * 0.95 + (sample % 13 === 0 ? 0.8 : 0);
          context.globalAlpha = opacity;
          context.fillStyle = sample % 4 === 0 ? galaxy.coreColor : galaxy.armColor;
          context.beginPath();
          context.arc(x, y, particleRadius, 0, Math.PI * 2);
          context.fill();
        }
      }
      context.globalAlpha = 1;

      const core = context.createRadialGradient(0, 0, 0, 0, 0, galaxy.radius * 0.2);
      core.addColorStop(0, `rgba(${galaxy.coreColor}, 0.48)`);
      core.addColorStop(0.3, `rgba(${galaxy.coreColor}, 0.22)`);
      core.addColorStop(1, `rgba(${galaxy.coreColor}, 0)`);
      context.fillStyle = core;
      context.beginPath();
      context.arc(0, 0, galaxy.radius * 0.2, 0, Math.PI * 2);
      context.fill();
      context.restore();
    };

    const draw = (now: number) => {
      const time = reducedMotion ? 0 : now / 1000;
      const deltaTime = reducedMotion ? 0 : Math.min(Math.max((now - lastFrameAt) / 1000, 0), 0.05);
      lastFrameAt = now;
      context.clearRect(0, 0, width, height);

      const deepSpace = context.createLinearGradient(0, 0, width, height);
      deepSpace.addColorStop(0, 'rgba(11, 13, 30, 0.08)');
      deepSpace.addColorStop(0.5, `rgba(${accentRgb}, 0.035)`);
      deepSpace.addColorStop(1, 'rgba(8, 18, 34, 0.12)');
      context.fillStyle = deepSpace;
      context.fillRect(0, 0, width, height);

      nebulae.forEach((nebula) => drawNebula(nebula, time));
      galaxies.forEach((galaxy) => drawGalaxy(galaxy, time, deltaTime));

      stars.forEach((star) => {
        if (!reducedMotion) {
          star.x += star.driftX * deltaTime;
          star.y += star.driftY * deltaTime;
          if (star.x < -2) star.x = width + 2;
          if (star.x > width + 2) star.x = -2;
          if (star.y > height + 2) star.y = -2;
        }

        const twinkle = reducedMotion ? 1 : 0.62 + Math.sin(time * star.twinkleSpeed + star.phase) * 0.32;
        context.globalAlpha = star.opacity * twinkle;
        context.fillStyle = star.depth > 1.25 ? '#fff3df' : '#dce7ff';
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
        if (star.radius > 1.15) {
          context.globalAlpha *= 0.45;
          context.fillRect(star.x - star.radius * 2.3, star.y - 0.35, star.radius * 4.6, 0.7);
          context.fillRect(star.x - 0.35, star.y - star.radius * 2.3, 0.7, star.radius * 4.6);
        }
      });
      context.globalAlpha = 1;

      const pulse = 0.55 + Math.sin(time * 0.62) * 0.18;
      const beaconX = width * 0.34;
      const beaconY = height * 0.31;
      const beacon = context.createRadialGradient(beaconX, beaconY, 0, beaconX, beaconY, 46 + pulse * 25);
      beacon.addColorStop(0, `rgba(183, 207, 255, ${pulse * 0.13})`);
      beacon.addColorStop(1, 'rgba(183, 207, 255, 0)');
      context.fillStyle = beacon;
      context.fillRect(beaconX - 75, beaconY - 75, 150, 150);

      if (!reducedMotion && now >= nextShootingStarAt) {
        shootingStars.push({
          x: randomBetween(width * 0.25, width * 1.05),
          y: randomBetween(-height * 0.1, height * 0.58),
          velocityX: randomBetween(-650, -330),
          velocityY: randomBetween(160, 400),
          age: 0,
          lifetime: randomBetween(420, 780),
        });
        nextShootingStarAt = now + randomBetween(2200, 5600);
      }

      for (let index = shootingStars.length - 1; index >= 0; index -= 1) {
        const shootingStar = shootingStars[index];
        shootingStar.x += shootingStar.velocityX * deltaTime;
        shootingStar.y += shootingStar.velocityY * deltaTime;
        shootingStar.age += deltaTime * 1000;
        const opacity = Math.max(0, 1 - shootingStar.age / shootingStar.lifetime);
        const tail = context.createLinearGradient(
          shootingStar.x,
          shootingStar.y,
          shootingStar.x - shootingStar.velocityX * 0.16,
          shootingStar.y - shootingStar.velocityY * 0.16
        );
        tail.addColorStop(0, `rgba(255, 246, 224, ${opacity * 0.95})`);
        tail.addColorStop(0.35, `rgba(168, 196, 255, ${opacity * 0.45})`);
        tail.addColorStop(1, 'rgba(130, 145, 255, 0)');
        context.strokeStyle = tail;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(shootingStar.x, shootingStar.y);
        context.lineTo(
          shootingStar.x - shootingStar.velocityX * 0.16,
          shootingStar.y - shootingStar.velocityY * 0.16
        );
        context.stroke();
        if (shootingStar.age >= shootingStar.lifetime) shootingStars.splice(index, 1);
      }

      if (!reducedMotion && !document.hidden) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    const start = () => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(draw);
    };
    const onVisibilityChange = () => {
      if (document.hidden) window.cancelAnimationFrame(frameId);
      else if (!reducedMotion) start();
    };
    const onResize = () => {
      resize();
      if (reducedMotion) draw(performance.now());
    };

    resize();
    draw(0);
    if (!reducedMotion) start();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [reducedMotion, theme]);

  return <canvas ref={canvasRef} className="space-background" aria-hidden="true" />;
}
