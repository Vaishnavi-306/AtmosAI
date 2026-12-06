import React, { memo, useMemo } from 'react';

const WeatherBackground = memo(function WeatherBackground({ theme = 'dark', weatherCode = 0 }) {
  const isDark = theme === 'dark';

  // Determine if it's rainy
  const isRainy = [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(weatherCode);

  // Generate 28 randomized raindrops for smooth natural rain animation
  const raindrops = useMemo(() => {
    return Array.from({ length: 28 }).map((_, i) => ({
      id: i,
      left: `${(i * 3.6 + Math.random() * 2).toFixed(1)}%`,
      delay: `${(Math.random() * 1.5).toFixed(2)}s`,
      duration: `${(0.8 + Math.random() * 0.5).toFixed(2)}s`,
      opacity: (0.3 + Math.random() * 0.5).toFixed(2),
    }));
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden z-0 transition-colors duration-500">
      {/* Background Base Color / Gradient */}
      <div
        className={`absolute inset-0 transition-all duration-700 ${
          isDark
            ? 'bg-[#0F172A]'
            : 'bg-gradient-to-b from-[#E0F2FE] via-[#BAE6FD] to-[#E0F2FE]'
        }`}
      />

      {/* Decorative Atmosphere Glows (desktop/tablet only to keep mobile paint ultra-fast) */}
      <div
        className={`hidden sm:block absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl transition-opacity duration-700 ${
          isDark
            ? 'bg-sky-500/10'
            : 'bg-white/60'
        }`}
      />
      <div
        className={`hidden sm:block absolute top-1/4 -right-32 w-96 h-96 rounded-full blur-3xl transition-opacity duration-700 ${
          isDark
            ? 'bg-indigo-500/10'
            : 'bg-sky-300/40'
        }`}
      />

      {/* Animated Clouds at the top */}
      <div className="absolute top-0 left-0 right-0 h-64 overflow-hidden opacity-85">
        {/* Layer 1: Slow Drift Cloud */}
        <div className="absolute -top-12 -left-10 w-[120%] animate-cloud-slow">
          <svg
            viewBox="0 0 1440 320"
            className={`w-full h-44 transition-colors duration-500 ${
              isDark ? 'fill-slate-800/40' : 'fill-white/70'
            }`}
            preserveAspectRatio="none"
          >
            <path d="M0,96L48,112C96,128,192,160,288,165.3C384,171,480,149,576,128C672,107,768,85,864,96C960,107,1056,149,1152,154.7C1248,160,1344,128,1392,112L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"></path>
          </svg>
        </div>

        {/* Layer 2: Fast Drift Cloud */}
        <div className="absolute -top-16 -right-10 w-[115%] animate-cloud-fast">
          <svg
            viewBox="0 0 1440 320"
            className={`w-full h-40 transition-colors duration-500 ${
              isDark ? 'fill-slate-800/60' : 'fill-white/85'
            }`}
            preserveAspectRatio="none"
          >
            <path d="M0,64L60,85.3C120,107,240,149,360,149.3C480,149,600,107,720,106.7C840,107,960,149,1080,154.7C1200,160,1320,128,1380,112L1440,96L1440,0L1380,0C1320,0,1200,0,1080,0C960,0,840,0,720,0C600,0,480,0,360,0C240,0,120,0,60,0L0,0Z"></path>
          </svg>
        </div>
      </div>

      {/* Animated Raindrops (Lightweight subset on small mobile screens) */}
      <div className="absolute inset-0">
        {raindrops.slice(0, isRainy ? 28 : 14).map((drop, idx) => (
          <div
            key={drop.id}
            className={`raindrop ${isDark ? 'raindrop-dark' : ''} ${idx >= 8 ? 'hidden sm:block' : ''}`}
            style={{
              left: drop.left,
              animationDelay: drop.delay,
              animationDuration: drop.duration,
              opacity: isRainy ? drop.opacity : Number(drop.opacity) * 0.4,
            }}
          />
        ))}
      </div>
    </div>
  );
});

export default WeatherBackground;