import styled from "@emotion/styled";
import { color, font, radius, space } from "@/common/design-system";
export const Lab = styled.div`
  max-width: 1560px; margin: 0 auto; padding: 24px clamp(12px, 3vw, 36px) 48px;
  color: ${color.text};
  h1,h2,h3,p { margin:0; }
  h1 { font-size: clamp(1.5rem,3vw,2.15rem); }
  h2 { font-size:1.15rem; }
  .lab-header { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:20px; }
  .lab-muted { color:${color.textSubtle}; font-size:.875rem; }
  .lab-stats,.lab-actions,.lab-filters {display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
  .lab-stat { padding:10px 14px; border:1px solid ${color.border}; border-radius:${radius.md}; min-width:90px; }
  .lab-stat strong {font-size:1.15rem;display:block;}
  .lab-grid {display:grid;grid-template-columns:minmax(220px,270px) minmax(0,1fr);gap:16px;align-items:start;}
  .lab-panel { min-width:0; background:${color.surface}; border:1px solid ${color.border}; border-radius:${radius.md}; padding:16px; }
  .lab-sidebar {position:sticky;top:76px;max-height:calc(100vh - 95px);display:flex;flex-direction:column;gap:10px;overflow:auto;}
  .lab-problems {display:flex;flex-direction:column;gap:4px;min-height:0;overflow-y:auto;}
  .lab-problem-link {color:${color.text};display:grid;grid-template-columns:20px 1fr;align-items:start;gap:8px;border:1px solid transparent;padding:9px;border-radius:${radius.sm};text-decoration:none;font-size:.9rem;}
  .lab-problem-link:hover,.lab-problem-link[aria-current=page] {background:${color.surfaceHover};border-color:${color.border};}
  .lab-problem-link[aria-current=page] {border-inline-start:3px solid ${color.accent};}
  .lab-workspace {display:grid;grid-template-columns:minmax(240px,.85fr) minmax(0,1.15fr);gap:14px;align-items:start;}
  .lab-problem,.lab-code {display:flex;flex-direction:column;gap:14px; min-width:0;}
  .lab-prompt {line-height:1.65;word-break:keep-all;overflow-wrap:anywhere;}
  .lab-badge {font-size:.75rem;padding:3px 8px;border-radius:999px;color:${color.text};background:${color.surfaceHover};}
  .lab-badge[data-difficulty=easy], .lab-pass {color:#16803c;}
  .lab-badge[data-difficulty=medium] {color:#b7791f;}
  .lab-badge[data-difficulty=hard],.lab-fail {color:#d13b3b;}
  .lab-editor {border:1px solid ${color.border};border-radius:${radius.md};background:${color.codeBg};min-height:350px;overflow:hidden;}
  .lab-editor .cm-editor {min-height:350px;}
  .lab-editor .cm-scroller {max-height:60vh;overflow:auto;}
  pre {white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;background:${color.codeBg};padding:10px;border-radius:${radius.sm};max-height:240px;overflow:auto;margin:0;font-family:${font.mono};font-size:.83rem;}
  button,select,input,textarea {font:inherit;color:inherit;}
  button,select,input,textarea {border:1px solid ${color.border};background:${color.surface};border-radius:${radius.sm};padding:8px 10px;}
  button {cursor:pointer;font-size:.88rem;font-weight:600;}
  button:hover:not(:disabled) {background:${color.surfaceHover};}
  button:disabled {opacity:.5;cursor:not-allowed;}
  button.lab-primary {background:${color.accent};border-color:${color.accent};color:white;}
  button.lab-primary:hover:not(:disabled) {filter:brightness(.92);}
  textarea {width:100%;font-family:${font.mono};font-size:.85rem;resize:vertical;}
  .lab-sidebar input,.lab-sidebar select {width:100%;min-width:0;font-size:.85rem;}
  .lab-result {border:1px solid ${color.border};border-radius:${radius.sm};padding:10px;display:flex;flex-direction:column;gap:7px;}
  .lab-result-title {display:flex;justify-content:space-between;align-items:center;gap:8px;}
  .lab-result-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
  .lab-banner {border:1px solid ${color.accent};background:${color.accentSoft};padding:12px;border-radius:${radius.md};display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;}
  details {font-size:.9rem;} summary {cursor:pointer;font-weight:600;}
  .lab-example {border:1px solid ${color.border};padding:10px;border-radius:${radius.sm};display:flex;flex-direction:column;gap:6px;}
  @media(max-width:1100px){.lab-workspace {grid-template-columns:1fr;}}
  @media(max-width:720px){.lab-grid{grid-template-columns:1fr;} .lab-sidebar{position:static;max-height:340px;} .lab-workspace{grid-template-columns:minmax(0,1fr);} .lab-editor,.lab-editor .cm-editor{min-height:280px;}}
`;
