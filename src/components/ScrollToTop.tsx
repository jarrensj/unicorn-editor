import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Client-side navigation keeps the previous page's scroll position, so links in
// the footer would open the next page at the bottom. Back, forward, and reload
// (POP) are left alone so the browser can restore where the user was.
const ScrollToTop = () => {
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType === "POP" || hash) return;
    window.scrollTo(0, 0);
  }, [key, hash, navigationType]);

  return null;
};

export default ScrollToTop;
