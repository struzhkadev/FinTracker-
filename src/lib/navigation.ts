type RouterLike = {
  canGoBack: () => boolean;
  back: () => void;
  replace: (href: '/') => void;
};

export function goBackOrHome(router: RouterLike): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}
