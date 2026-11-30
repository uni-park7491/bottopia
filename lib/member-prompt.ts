export const memberPromptNotice = {
  ko: '프롬프트 열람·복사는 로그인 후 이용할 수 있습니다. 처음 로그인하면 자동 가입됩니다.',
  en: 'Sign in to view and copy prompts. Your first sign-in creates an account.',
  zh: '登录后可查看和复制提示词。首次登录会自动注册。',
  ja: 'ログイン後にプロンプトを閲覧・コピーできます。初回ログインで登録されます。',
};

export const memberPromptPlaceholder = {
  ko: '프롬프트 복사 버튼을 누르면 원문을 불러와 표시합니다.',
  en: 'Use Copy prompt to load and display the original prompt.',
  zh: '点击复制提示词以加载并显示原文。',
  ja: 'プロンプトをコピーを押すと原文が読み込まれ、表示されます。',
};

export async function loadMemberPrompt(url: string, locale: string) {
  const response = await fetch(url, { cache: 'no-store' });
  if (response.status === 401) {
    const next = window.location.pathname + window.location.search;
    window.location.assign(`/login?${new URLSearchParams({ next, lang: locale, reason: 'prompt' })}`);
    return null;
  }
  if (!response.ok) throw new Error('Prompt unavailable');
  return await response.json() as { prompt: string; negativePrompt: string };
}
