/** Public settings only. Never infer an enabled Apple integration from a client ID. */
export function providerAvailability(
  configured: boolean,
  settings: { external?: Record<string, unknown>; disable_signup?: boolean } | null | undefined,
  fallback: (id: string) => boolean,
) {
  const external = settings?.external;
  return {
    google: configured && (external?.google ?? fallback('google')) === true,
    kakao: configured && (external?.kakao ?? fallback('kakao')) === true,
    naver: configured && fallback('naver'),
    apple: configured && external?.apple === true,
    email: configured && external?.email === true,
    signup: configured && external?.email === true && settings?.disable_signup === false,
  };
}
