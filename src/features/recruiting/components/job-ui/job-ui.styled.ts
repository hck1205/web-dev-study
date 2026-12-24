import styled from "@emotion/styled";
import { color, font, radius, space } from "@/common/design-system";

export const Panel = styled.section`
  display: grid; gap: ${space[3]}; padding: ${space[4]}; margin-bottom: ${space[4]};
  border: 1px solid ${color.border}; border-radius: ${radius.lg}; background: ${color.surface};
  min-width: 0; overflow-wrap: anywhere;
  h2,h3,p { margin: 0; } h2 { font-size: ${font.size.lg}; }
  h3 { font-size: ${font.size.base}; }
  a { color: ${color.accent}; }
  input:not([type="checkbox"]),select,button {
    min-width: 0; max-width: 100%; min-height: 2.75rem; font: inherit;
    border: 1px solid ${color.border}; border-radius: ${radius.md};
    padding: ${space[2]} ${space[3]}; background: ${color.surface}; color: ${color.text};
  }
`;
export const Row = styled.div`
  display: flex; flex-wrap: wrap; gap: ${space[2]}; align-items: center;
`;
export const Item = styled.div`
  display: grid; gap: ${space[2]}; padding: ${space[3]} 0; border-top: 1px solid ${color.border};
  overflow-wrap: anywhere;
  label { display: flex; align-items: center; gap: ${space[2]}; min-height: 2.75rem; }
  input[type="checkbox"] { accent-color: ${color.accent}; }
`;
export const Small = styled.p`
  font-size: ${font.size.sm}; color: ${color.textMuted}; line-height: ${font.leading.normal};
`;
export const Status = styled.span<{ closed?: boolean }>`
  display: inline-flex; font-size: ${font.size.xs}; border-radius: ${radius.md}; border: 1px solid ${color.border};
  padding: ${space[1]} ${space[2]}; color: ${p => p.closed ? color.textMuted : color.accent};
  font-weight: ${font.weight.semibold};
`;
