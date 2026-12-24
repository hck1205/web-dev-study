import styled from "@emotion/styled";
import Link from "@/common/routing/link";
import { color, font, radius, space } from "@/common/design-system";

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${space[3]};
  margin-bottom: ${space[5]};
  color: ${color.textMuted};
  select {
    min-height: 2.75rem;
    max-width: 100%;
    padding: 0 ${space[3]};
    color: ${color.text};
    background: ${color.surface};
    border: 1px solid ${color.border};
    border-radius: ${radius.md};
    font: inherit;
  }
`;

export const Units = styled.div`
  display: grid;
  gap: ${space[4]};
  margin-bottom: ${space[8]};
`;

export const Unit = styled.section`
  display: grid;
  min-width: 0;
  gap: ${space[3]};
  padding: ${space[5]};
  border: 1px solid ${color.border};
  border-radius: ${radius.lg};
  background: ${color.surface};
  overflow-wrap: anywhere;
  h2, p { margin: 0; }
  h2 { font-size: ${font.size.lg}; }
  p { line-height: ${font.leading.normal}; color: ${color.textMuted}; }
`;

export const Meta = styled.p`
  font-size: ${font.size.xs};
  color: ${color.textSubtle};
`;

export const Tasks = styled.ul`
  display: grid;
  gap: ${space[1]};
  padding: 0;
  margin: 0;
  list-style: none;
  label {
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    gap: ${space[2]};
    cursor: pointer;
    line-height: ${font.leading.normal};
  }
  input { flex: 0 0 auto; accent-color: ${color.accent}; }
`;

export const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${space[2]};
`;

export const StudyLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 ${space[3]};
  border: 1px solid ${color.border};
  border-radius: ${radius.md};
  color: ${color.accent};
  text-decoration: none;
  font-size: ${font.size.sm};
  &:hover { border-color: ${color.accent}; }
`;
