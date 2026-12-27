import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          elevated: 'var(--color-surface-elevated)',
        },
        ink: {
          DEFAULT: 'var(--color-ink)',
          muted: 'var(--color-ink-muted)',
        },
        line: {
          DEFAULT: 'var(--color-line)',
          strong: 'var(--color-line-strong)',
        },
        'on-accent': 'var(--color-on-accent)',
        focus: 'var(--color-focus)',
        mint: {
          DEFAULT: 'var(--color-mint)',
          soft: 'var(--color-mint-soft)',
          strong: 'var(--color-mint-strong)',
        },
        honey: {
          DEFAULT: 'var(--color-honey)',
          soft: 'var(--color-honey-soft)',
          strong: 'var(--color-honey-strong)',
        },
        peach: {
          DEFAULT: 'var(--color-peach)',
          soft: 'var(--color-peach-soft)',
          strong: 'var(--color-peach-strong)',
        },
        sky: {
          DEFAULT: 'var(--color-sky)',
          soft: 'var(--color-sky-soft)',
          strong: 'var(--color-sky-strong)',
        },
        berry: {
          DEFAULT: 'var(--color-berry)',
          soft: 'var(--color-berry-soft)',
          strong: 'var(--color-berry-strong)',
        },
        success: {
          DEFAULT: 'var(--color-success)',
          soft: 'var(--color-success-soft)',
          strong: 'var(--color-success-strong)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          soft: 'var(--color-warning-soft)',
          strong: 'var(--color-warning-strong)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          soft: 'var(--color-danger-soft)',
          strong: 'var(--color-danger-strong)',
        },
      },
      fontFamily: {
        sans: ['var(--font-body)'],
        body: ['var(--font-body)'],
        display: ['var(--font-display)'],
        num: ['var(--font-num)'],
      },
      borderRadius: {
        card: 'var(--radius-md)',
        pill: 'var(--radius-full)',
      },
    },
  },
  plugins: [],
};

export default config;
