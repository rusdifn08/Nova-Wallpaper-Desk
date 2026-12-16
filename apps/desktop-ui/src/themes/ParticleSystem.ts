import { Container, Graphics } from 'pixi.js';

export type WeatherKind = 'clear' | 'rain' | 'storm' | 'snow' | 'sakura' | 'leaves' | 'fireflies' | 'bubbles';

interface Particle {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  rotSpeed: number;
  life: number;
}

export class ParticleSystem {
  public readonly container = new Container();
  private pool: Particle[] = [];
  private weather: WeatherKind = 'clear';
  private width = 1920;
  private height = 1080;
  private density = 1.0;
  private lightningAlpha = 0;
  private lightningFlash = new Graphics();

  constructor() {
    this.container.addChild(this.lightningFlash);
  }

  public resize(w: number, h: number) {
    this.width = w;
    this.height = h;
  }

  public configure(weather: WeatherKind, density: number) {
    this.density = Math.max(0, Math.min(1.5, density));
    if (this.weather === weather && this.pool.length > 0) {
      this.adjustCount();
      return;
    }
    this.weather = weather;
    this.rebuildPool();
  }

  private targetCount(): number {
    const base = (() => {
      switch (this.weather) {
        case 'clear':
          return 0;
        case 'rain':
          return 95;
        case 'storm':
          return 135;
        case 'snow':
          return 75;
        case 'sakura':
          return 38;
        case 'leaves':
          return 32;
        case 'fireflies':
          return 36;
        case 'bubbles':
          return 42;
      }
    })();
    return Math.round(base * this.density);
  }

  private rebuildPool() {
    for (const p of this.pool) {
      p.gfx.destroy();
    }
    this.pool = [];
    this.adjustCount();
  }

  private adjustCount() {
    const target = this.targetCount();
    while (this.pool.length < target) {
      this.pool.push(this.createParticle(true));
    }
    while (this.pool.length > target) {
      const rem = this.pool.pop();
      rem?.gfx.destroy();
    }
  }

  private createParticle(randomY: boolean): Particle {
    const g = new Graphics();
    const x = Math.random() * this.width;
    const y = randomY ? Math.random() * this.height : -20;
    const phase = Math.random() * Math.PI * 2;
    let vx = 0;
    let vy = 1;
    let size = 4;
    let rotSpeed = 0;

    switch (this.weather) {
      case 'rain':
      case 'storm': {
        size = 14 + Math.random() * 16;
        vx = this.weather === 'storm' ? -4.5 : -2.0;
        vy = this.weather === 'storm' ? 18 + Math.random() * 8 : 13 + Math.random() * 6;
        g.moveTo(0, 0).lineTo(vx * 0.9, size).stroke({ width: 1.5, color: 0xcbe7ff, alpha: 0.45 });
        break;
      }
      case 'snow': {
        size = 2 + Math.random() * 3.5;
        vx = (Math.random() - 0.5) * 0.6;
        vy = 0.8 + Math.random() * 1.4;
        g.circle(0, 0, size).fill({ color: 0xffffff, alpha: 0.82 });
        break;
      }
      case 'sakura': {
        size = 4.5 + Math.random() * 4;
        vx = 0.7 + Math.random() * 1.1;
        vy = 1.0 + Math.random() * 1.1;
        rotSpeed = (Math.random() - 0.5) * 0.06;
        g.ellipse(0, 0, size, size * 0.6).fill({ color: 0xffb3c6, alpha: 0.85 });
        break;
      }
      case 'leaves': {
        size = 5 + Math.random() * 4;
        vx = 0.9 + Math.random() * 1.2;
        vy = 1.2 + Math.random() * 1.1;
        rotSpeed = (Math.random() - 0.5) * 0.05;
        const colors = [0x8ce99a, 0xffb703, 0xf4a261, 0x74c69d];
        const col = colors[Math.floor(Math.random() * colors.length)];
        g.ellipse(0, 0, size * 1.1, size * 0.55).fill({ color: col, alpha: 0.82 });
        break;
      }
      case 'fireflies': {
        size = 2.5 + Math.random() * 2.5;
        vx = (Math.random() - 0.5) * 0.6;
        vy = (Math.random() - 0.5) * 0.5;
        g.circle(0, 0, size * 2.2).fill({ color: 0xffe066, alpha: 0.20 });
        g.circle(0, 0, size).fill({ color: 0xfff3b0, alpha: 0.92 });
        break;
      }
      case 'bubbles': {
        size = 3 + Math.random() * 6;
        vx = (Math.random() - 0.5) * 0.4;
        vy = -(0.8 + Math.random() * 1.3);
        g.circle(0, 0, size).stroke({ width: 1.4, color: 0xa8f9ff, alpha: 0.65 });
        g.circle(-size * 0.3, -size * 0.3, size * 0.25).fill({ color: 0xffffff, alpha: 0.75 });
        break;
      }
      default:
        break;
    }

    g.x = x;
    g.y = y;
    this.container.addChild(g);

    return {
      gfx: g,
      x,
      y,
      vx,
      vy,
      size,
      phase,
      rotSpeed,
      life: Math.random() * 100,
    };
  }

  public update(dtFactor: number) {
    if (this.weather === 'storm') {
      if (this.lightningAlpha > 0) {
        this.lightningAlpha = Math.max(0, this.lightningAlpha - 0.03 * dtFactor);
      } else if (Math.random() < 0.0025 * dtFactor) {
        this.lightningAlpha = 0.28;
      }
      this.lightningFlash.clear();
      if (this.lightningAlpha > 0.005) {
        this.lightningFlash.rect(0, 0, this.width, this.height).fill({ color: 0xeef6ff, alpha: this.lightningAlpha });
      }
    } else if (this.lightningAlpha > 0) {
      this.lightningAlpha = 0;
      this.lightningFlash.clear();
    }

    for (const p of this.pool) {
      p.life += 0.03 * dtFactor;
      if (this.weather === 'snow' || this.weather === 'sakura' || this.weather === 'leaves') {
        p.x += (p.vx + Math.sin(p.life + p.phase) * 0.75) * dtFactor;
        p.y += p.vy * dtFactor;
        p.gfx.rotation += p.rotSpeed * dtFactor;
      } else if (this.weather === 'fireflies') {
        p.x += (p.vx + Math.sin(p.life * 0.8 + p.phase) * 0.4) * dtFactor;
        p.y += (p.vy + Math.cos(p.life * 0.7 + p.phase) * 0.35) * dtFactor;
        p.gfx.alpha = 0.35 + 0.65 * Math.abs(Math.sin(p.life * 1.4 + p.phase));
      } else if (this.weather === 'bubbles') {
        p.x += Math.sin(p.life * 1.5 + p.phase) * 0.4 * dtFactor;
        p.y += p.vy * dtFactor;
      } else {
        p.x += p.vx * dtFactor;
        p.y += p.vy * dtFactor;
      }

      if (this.weather === 'bubbles') {
        if (p.y < -20) {
          p.y = this.height + 20;
          p.x = Math.random() * this.width;
        }
      } else if (this.weather === 'fireflies') {
        if (p.x < 0) p.x = this.width;
        if (p.x > this.width) p.x = 0;
        if (p.y < 0) p.y = this.height;
        if (p.y > this.height) p.y = 0;
      } else {
        if (p.y > this.height + 24) {
          p.y = -20;
          p.x = Math.random() * this.width;
        }
        if (p.x > this.width + 24) p.x = -20;
        if (p.x < -24) p.x = this.width + 20;
      }

      p.gfx.x = p.x;
      p.gfx.y = p.y;
    }
  }
}
