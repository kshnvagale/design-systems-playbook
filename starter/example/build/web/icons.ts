// Generated from icons/*.svg by build-tokens.mjs. Do not edit.
export type IconName = 'arrow-right' | 'check';
export interface IconPath { d: string; fill: string; fillRule?: 'evenodd'; stroke?: string; strokeWidth?: number; strokeLinecap?: 'butt' | 'round' | 'square'; strokeLinejoin?: 'miter' | 'round' | 'bevel' }
export interface IconData { viewBox: string; /** Flip it in right-to-left languages. */ mirror: boolean; paths: IconPath[] }
export const icons: Record<IconName, IconData> = {
  "arrow-right": {
    "viewBox": "0 0 24 24",
    "mirror": true,
    "paths": [
      {
        "d": "M5 12L19 12",
        "fill": "none",
        "stroke": "currentColor",
        "strokeWidth": 2,
        "strokeLinecap": "butt",
        "strokeLinejoin": "miter"
      },
      {
        "d": "M13 6l6 6-6 6",
        "fill": "none",
        "stroke": "currentColor",
        "strokeWidth": 2,
        "strokeLinecap": "butt",
        "strokeLinejoin": "miter"
      }
    ]
  },
  "check": {
    "viewBox": "0 0 24 24",
    "mirror": false,
    "paths": [
      {
        "d": "M5 12.5L10 17.5L19 7.5",
        "fill": "none",
        "stroke": "currentColor",
        "strokeWidth": 2,
        "strokeLinecap": "butt",
        "strokeLinejoin": "miter"
      }
    ]
  }
};
