import { useLocation, useNavigate, useParams as useRouterParams } from "react-router-dom";

export function usePathname() { return useLocation().pathname; }
export function useRouter() {
  const navigate = useNavigate();
  return { push: (href: string) => navigate(href), replace: (href: string) => navigate(href), back: () => navigate(-1) };
}
export function useParams<T extends Record<string, string | string[] | undefined>>() {
  const params = useRouterParams();
  const { "*": splat, ...rest } = params;
  return { ...rest, ...(splat === undefined ? {} : { path: splat.split("/").filter(Boolean) }) } as T;
}
