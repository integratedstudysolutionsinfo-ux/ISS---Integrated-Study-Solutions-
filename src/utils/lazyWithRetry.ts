import { lazy, ComponentType, LazyExoticComponent } from 'react';

/**
 * Enhanced React.lazy with automatic retries for module script loading failures.
 * Prevents "TypeError: Importing a module script failed" when chunks update or connection hiccups.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  interval = 500
): LazyExoticComponent<T> {
  return lazy(() => {
    const attempt = (remaining: number): Promise<{ default: T }> => {
      return factory().catch((error) => {
        if (remaining > 0) {
          return new Promise((resolve) => setTimeout(resolve, interval)).then(() =>
            attempt(remaining - 1)
          );
        }

        // If it's a dynamic module script error (e.g., stale chunk or network glitch),
        // perform a one-time clean page reload to fetch the latest assets.
        const msg = String(error?.message || '');
        if (
          msg.includes('Importing a module script failed') ||
          msg.includes('Failed to fetch dynamically imported module') ||
          msg.includes('error loading dynamically imported module') ||
          error?.name === 'TypeError'
        ) {
          const key = 'chunk_retry_key_' + window.location.pathname;
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, '1');
            window.location.reload();
            return new Promise<{ default: T }>(() => {});
          }
          sessionStorage.removeItem(key);
        }

        throw error;
      });
    };

    return attempt(retries);
  });
}
