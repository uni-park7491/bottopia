'use client';
import { useEffect, useRef, useState } from 'react';
import { clearDraft, readDraft, type StudioDraft } from './draft';
import ui from './import.module.css';

export default function DraftImport({ onImport }: { onImport: (draft: StudioDraft) => Promise<void> }) {
  const [draft, setDraft] = useState(readDraft);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!draft || !modal.current) return;
    const element = modal.current;
    element.showModal();
    return () => element.close();
  }, [draft]);
  if (!draft) return null;
  function dismiss() { clearDraft(); setDraft(null); }
  async function confirm() {
    if (saving) return;
    const stored = readDraft();
    if (!stored || JSON.stringify(stored) !== JSON.stringify(draft)) {
      setError('초안 보관 시간이 지났습니다. 창작실에서 다시 보내 주세요.'); return;
    }
    setSaving(true);
    try { await onImport(stored); dismiss(); }
    catch (e) { setError(e instanceof Error ? e.message : '저장 상태를 확인한 뒤 다시 시도해 주세요.'); }
    finally { setSaving(false); }
  }
  return <dialog ref={modal} className={ui.dialog} aria-labelledby="studio-import-title" onKeyDown={e=>e.stopPropagation()}
    onCancel={e=>{e.preventDefault(); if (!saving) dismiss();}}>
    <h2 id="studio-import-title">창작실 초안을 열까요?</h2>
    <p>{draft.kind === 'image' ? '이미지' : '영상'} · {draft.resolution} · {draft.aspectRatio}{draft.kind === 'video' ? ' · ' + draft.durationSeconds + '초' : ''}</p>
    <p>새 캔버스에 노드 1개를 추가합니다. 기존 작업은 그대로 남고, 생성 버튼을 누르기 전까지 크레딧은 사용되지 않습니다.</p>
    {error && <p role="alert">{error}</p>}
    <div><button disabled={saving} onClick={dismiss}>초안 버리기</button><button disabled={saving} onClick={confirm}>{saving ? '저장 중…' : '새 캔버스에 추가'}</button></div>
  </dialog>;
}
