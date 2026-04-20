import {
  useLocation,
  useNavigate,
  useSearchParams as useReactRouterSearchParams,
} from "react-router-dom";

export const useRouter = () => {
  const navigate = useNavigate();

  return {
    back: () => navigate(-1),
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, { replace: true }),
  };
};

export const usePathname = () => useLocation().pathname;

export const useSearchParams = () => useReactRouterSearchParams()[0];

export const redirect = (href: string) => {
  if (typeof window !== "undefined") {
    window.location.replace(href);
  }

  throw new Error(`Redirected to ${href}`);
};

export const notFound = () => {
  throw new Error("Not Found");
};
