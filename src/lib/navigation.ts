/**
 * Навигация «назад» с запасным вариантом.
 *
 * Экраны можно открыть по прямой ссылке (`fintracker://subscriptions`), и тогда
 * возвращаться некуда: `router.back()` ничего не разворачивает, а в консоли
 * появляется `The action 'GO_BACK' was not handled by any navigator`.
 * Поэтому сначала спрашиваем историю, а если её нет — уходим на главную.
 */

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
