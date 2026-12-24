import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string; children?: ReactNode; prefetch?: boolean | null; replace?: boolean; scroll?: boolean;
};
const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _prefetch, replace, scroll: _scroll, ...props }, ref) {
  if (!href.startsWith("/") || href.startsWith("//") || props.target === "_blank" || props.download) return <a ref={ref} href={href} {...props} />;
  return <RouterLink ref={ref} to={href} replace={replace} {...props} />;
});
export default Link;
