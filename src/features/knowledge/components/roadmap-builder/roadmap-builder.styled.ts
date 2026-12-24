import styled from "@emotion/styled";
import { color, font, radius, space } from "@/common/design-system";

export const Panel = styled.section`
  display: grid;
  gap: ${space[3]};
  padding: ${space[4]};
  margin-bottom: ${space[4]};
  border: 1px solid ${color.border};
  border-radius: ${radius.lg};
  background: ${color.surface};
  min-width: 0;
  h2, h3, p { margin: 0; overflow-wrap: anywhere; }
  h2 { font-size: ${font.size.lg}; }
  h3 { font-size: ${font.size.base}; }
  label { display: grid; gap: ${space[1]}; }
  input:not([type="checkbox"]), textarea, select, button {
    min-width: 0; max-width: 100%; min-height: 2.75rem;
    border: 1px solid ${color.border}; border-radius: ${radius.md};
    color: ${color.text}; background: ${color.surface}; font: inherit;
    padding: ${space[2]} ${space[3]};
  }
  textarea { resize: vertical; }
  button { cursor: pointer; color: ${color.accent}; }
  button[disabled] { opacity: .5; cursor: default; }
  a { color: ${color.accent}; overflow-wrap: anywhere; }
  input[type="checkbox"] { accent-color: ${color.accent}; }
`;
export const Row = styled.div`
  display: flex; flex-wrap: wrap; align-items: center; gap: ${space[2]};
`;
export const Item = styled.div`
  display: grid; gap: ${space[2]}; padding: ${space[3]} 0;
  border-top: 1px solid ${color.border}; min-width: 0; overflow-wrap: anywhere;
  label { display: flex; align-items: center; gap: ${space[2]}; min-height: 2.75rem; }
`;
export const Small = styled.p`
  font-size: ${font.size.sm}; color: ${color.textMuted}; line-height: ${font.leading.normal};
`;
