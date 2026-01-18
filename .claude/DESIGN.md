# Frontend Design Guide

## Using the Frontend Design Skill

This project has access to the **frontend-design** skill for creating distinctive, production-quality UIs.

### How to Use

1. **Invoke the skill directly:**
   ```
   /frontend-design
   ```

2. **When asking Claude to build UI components:**
   - Request: "Use the frontend-design skill to create a trading interface"
   - Claude will automatically invoke the skill when appropriate

## Quick Design Rules

### ❌ Avoid (Generic AI Slop)

- **Fonts**: Inter, Roboto, Arial, Space Grotesk
- **Colors**: Purple gradients on white backgrounds
- **Layouts**: Default Shadcn styling without customization
- **Motion**: No animations or generic fade-ins

### ✅ Use (Distinctive Design)

- **Fonts**: JetBrains Mono, IBM Plex, Fraunces, Cabinet Grotesk, Manrope
- **Colors**: Cohesive themes (cyberpunk, brutalist, ocean, terminal)
- **Layouts**: Context-specific, memorable designs
- **Motion**: Orchestrated page-load animations with staggered delays

## Current Project Aesthetic

**Recommended Theme**: Cyberpunk Terminal / DeFi Tech

**Why**: This is a Solana AMM frontend - lean into the crypto/tech aesthetic with:
- Monospaced fonts (JetBrains Mono, DM Mono)
- Neon accents on dark backgrounds
- Sharp borders and geometric patterns
- Terminal-inspired UI elements
- Smooth animations for transaction feedback

## Color Palette Suggestion

```css
:root {
  /* Cyberpunk DeFi Theme */
  --background: 10 10 15;           /* Deep dark blue-black */
  --foreground: 200 255 220;        /* Mint green text */
  --primary: 0 255 170;             /* Neon green (Solana-inspired) */
  --secondary: 100 80 255;          /* Electric purple */
  --accent: 255 90 140;             /* Hot pink for CTAs */
  --muted: 25 25 35;                /* Subtle dark panels */
  --border: 0 255 170 / 0.2;        /* Translucent green borders */
  --chart-positive: 0 255 170;      /* Green for gains */
  --chart-negative: 255 60 100;     /* Red for losses */
}
```

## Typography Stack

```css
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=DM+Sans:wght@400;500;700&display=swap');

:root {
  --font-mono: 'JetBrains Mono', monospace;
  --font-sans: 'DM Sans', sans-serif;
}

/* Usage */
.heading { font-family: var(--font-mono); }
.body { font-family: var(--font-sans); }
```

## Key Components to Customize

### Trading Cards
```tsx
<div className="bg-background/95 border-2 border-primary/20 rounded-none p-6
                backdrop-blur-sm relative overflow-hidden
                hover:border-primary/40 transition-all duration-300">
  {/* Neon glow effect */}
  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
  <div className="relative z-10">
    {/* Content */}
  </div>
</div>
```

### Buttons
```tsx
<button className="px-6 py-3 bg-primary text-background font-mono font-bold
                   uppercase tracking-wider text-sm
                   hover:bg-primary/90 hover:shadow-[0_0_20px_rgba(0,255,170,0.3)]
                   transition-all duration-200 relative overflow-hidden
                   before:absolute before:inset-0 before:bg-white/10
                   before:translate-x-[-100%] hover:before:translate-x-0
                   before:transition-transform before:duration-300">
  Execute Trade
</button>
```

### Charts/Stats
```tsx
<div className="font-mono text-xl font-bold">
  <span className="text-chart-positive">+12.4%</span>
  <span className="text-muted mx-2">|</span>
  <span className="text-foreground/60">24h Volume</span>
</div>
```

## Animation Examples

### Page Load Sequence
```tsx
<div className="space-y-4">
  <div className="animate-fadeInUp [animation-delay:100ms]">
    <WalletConnectButton />
  </div>
  <div className="animate-fadeInUp [animation-delay:200ms]">
    <PoolStats />
  </div>
  <div className="animate-fadeInUp [animation-delay:300ms]">
    <SwapInterface />
  </div>
</div>

{/* In globals.css */}
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fadeInUp {
  animation: fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  opacity: 0;
}
```

## Background Patterns

```css
/* Circuit board pattern */
.circuit-bg {
  background-color: #0a0e15;
  background-image:
    repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,170,0.03) 2px, rgba(0,255,170,0.03) 4px),
    repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,255,170,0.03) 2px, rgba(0,255,170,0.03) 4px);
  background-size: 50px 50px;
}

/* Radial glow */
.glow-bg {
  background:
    radial-gradient(circle at 20% 20%, rgba(0,255,170,0.1) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(100,80,255,0.1) 0%, transparent 50%),
    #0a0e15;
}
```

## When Building Components

1. **Start with the aesthetic**: "Cyberpunk DeFi terminal interface"
2. **Choose distinctive fonts**: JetBrains Mono for data, DM Sans for body
3. **Use the color system**: Primary (neon green), Secondary (purple), Accent (pink)
4. **Add atmosphere**: Gradients, glows, borders with transparency
5. **Orchestrate motion**: Stagger animations, smooth hover states
6. **Test readability**: Ensure contrast ratios meet WCAG AA standards

## Resources

- **Full Design Guidelines**: See `.claude/skills.md`
- **Frontend Design Skill**: Invoke with `/frontend-design`
- **Shadcn Components**: `npx shadcn@latest add <component>`
- **Color Contrast Checker**: [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

---

**Remember**: Distinctive > Generic. Every component is an opportunity to create something memorable.
