import { type Metric, onCLS, onINP, onLCP } from 'web-vitals/attribution';
import { router } from '../router';

export function startVitals() {
  const endpoint = import.meta.env.VITE_VITALS_ENDPOINT;
  const currentRoute = () => router.state.matches.at(-1)?.routeId ?? 'unknown';
  const documentRoute = currentRoute();
  const visits = [{ time: 0, route: documentRoute }];
  router.subscribe('onResolved', () =>
    visits.push({ time: performance.now(), route: currentRoute() }),
  );
  const report = (metric: Metric, route: string, attribution: Record<string, unknown>) => {
    const payload = {
      name: metric.name,
      value: metric.value,
      id: metric.id,
      rating: metric.rating,
      route,
      release: __RELEASE__,
      renderer: __RENDERER__,
      attribution,
    };
    window.dispatchEvent(new CustomEvent('velocity:vital', { detail: payload }));
    if (endpoint)
      navigator.sendBeacon(
        endpoint,
        new Blob([JSON.stringify(payload)], { type: 'application/json' }),
      );
  };
  // Document-lifecycle metrics belong to the entry route, not the route at unload.
  onCLS((metric) =>
    report(metric, documentRoute, {
      target: metric.attribution.largestShiftTarget,
      largestShiftValue: metric.attribution.largestShiftValue,
    }),
  );
  onLCP((metric) =>
    report(metric, documentRoute, {
      target: metric.attribution.target,
      timeToFirstByte: metric.attribution.timeToFirstByte,
      resourceLoadDelay: metric.attribution.resourceLoadDelay,
      resourceLoadDuration: metric.attribution.resourceLoadDuration,
      elementRenderDelay: metric.attribution.elementRenderDelay,
    }),
  );
  onINP((metric) => {
    const attribution = metric.attribution;
    const route =
      visits.findLast((visit) => visit.time <= (attribution.interactionTime ?? Infinity))?.route ??
      documentRoute;
    report(metric, route, {
      target: attribution.interactionTarget,
      inputDelay: attribution.inputDelay,
      processingDuration: attribution.processingDuration,
      presentationDelay: attribution.presentationDelay,
      interactionType: attribution.interactionType,
    });
  });
}
