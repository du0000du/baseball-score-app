import nextVitals from 'eslint-config-next/core-web-vitals'

const eslintConfig = [
  { ignores: ['.next/**', 'public/**', 'next-env.d.ts'] },
  ...nextVitals,
  {
    rules: {
      // Next.js 16 で増えた規則。既存のコードに当たるので、書き直すまで警告にとどめる
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
]

export default eslintConfig
