import type { Config } from 'tailwindcss'

// CSS 変数の色に、Tailwind の透明度指定（/10 など）を効かせる。
// 透明度の指定がないふつうの色は、これまでどおり var(--x) のまま出す（古いブラウザでも色が消えない）。
// /10 などを付けたときだけ color-mix を使う（iOS 16.2 以降の Safari などが対応）。
type ColorArg = { opacityValue?: string }
// Tailwind 3 は色に関数を渡せる（型定義は文字列のみなので、型だけ合わせる）
const tok = (v: string) => ((({ opacityValue }: ColorArg) =>
  opacityValue === undefined || opacityValue === '1' || opacityValue.startsWith('var(')
    ? `var(${v})`
    : `color-mix(in srgb, var(${v}) calc(${opacityValue} * 100%), transparent)`) as unknown as string)

const config: Config = {
  darkMode: ['selector', ':is(.night, .board) &'],
  // 暗いテーマ = ナイター(.night)・スコアボード(.board)。デーゲーム(:root/.day)・グラウンド(.field)は明るいテーマ
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Design token palette (CSS variable–backed) ──────────────
        // 2026-12: 色は CSS 変数で持つため、そのままでは bg-theme/10 のような透明度指定が
        // 効かなかった（38か所が色なしになっていた）。color-mix で透明度を付けられるようにする。
        lv1:    tok('--bg_lv1'),          // bg: card / surface
        lv2:    tok('--bg_lv2'),          // bg: page / subtle
        theme:  tok('--theme'),           // interactive: buttons, active, focus
        'on-theme': tok('--on_theme'),    // text on bg-theme (button labels)
        accent: tok('--accent'),          // highlights: stats, scores, titles
        main:   tok('--main_text'),       // text: primary
        sub1:   tok('--sub_text_lv1'),    // text: secondary
        sub2:   tok('--sub_text_lv2'),    // text: muted
        s1:     tok('--stroke_lv1'),      // border: prominent
        s2:     tok('--stroke_lv2'),      // border: subtle

        // ── Semantic state tokens (mode-aware via CSS vars) ────────
        // Usage: bg-pos / text-pos-t  |  bg-neg / text-neg-t  |  bg-neu / text-neu-t
        pos:     tok('--pos_bg'),    // positive state background (hit, win)
        'pos-t': tok('--pos_text'),  // positive state text
        neg:     tok('--neg_bg'),    // negative state background (out, loss)
        'neg-t': tok('--neg_text'),  // negative state text
        neu:     tok('--neu_bg'),    // neutral state background (draw, hold)
        'neu-t': tok('--neu_text'),  // neutral state text

        // ── Legacy palette (kept for green/field accents) ───────────
        field: {
          50:  '#f0fdf4',
          500: '#16a34a',
          600: '#15803d',
          700: '#166534',
        },
      },
      keyframes: {
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.18s ease-out both',
        'fade-in': 'fadeIn 0.15s ease-out both',
      },
    },
  },
  plugins: [],
}

export default config
