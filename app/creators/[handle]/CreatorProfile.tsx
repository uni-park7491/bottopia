'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PreviewVideo from '../../components/PreviewVideo';
import CreatorAvatar from '../../components/CreatorAvatar';
import CreatorBadge from '../../components/CreatorBadge';
import type { ArchiveWork } from '../../components/CreatorArchive';
import type { PublicCreator } from '../../../lib/profiles';

type CreatorWork = ArchiveWork & { workType: string; remixOf: string | null };

const socialLinks = (profile: PublicCreator) => [
  ['INSTAGRAM', profile.instagramUrl], ['X', profile.xUrl], ['YOUTUBE', profile.youtubeUrl],
  ['TIKTOK', profile.tiktokUrl], ['WEBSITE', profile.websiteUrl],
] as const;

export default function CreatorProfile({ handle }: { handle: string }) {
  const [profile, setProfile] = useState<PublicCreator | null>(null);
  const [works, setWorks] = useState<CreatorWork[]>([]);
  const [failed, setFailed] = useState<'not-found' | 'unavailable' | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    fetch(`/api/creators/${encodeURIComponent(handle)}`).then((response) => response.ok ? response.json() : Promise.reject(response.status))
      .then((data) => { if (active) { setProfile(data.profile); setWorks(data.works ?? []); } })
      .catch((status) => { if (active) setFailed(status === 404 ? 'not-found' : 'unavailable'); });
    return () => { active = false; };
  }, [handle, retry]);

  function play(target: HTMLElement) { const video = target.querySelector('video'); if (video) void video.play().catch(() => undefined); }
  function stop(target: HTMLElement) { const video = target.querySelector('video'); if (video) { video.pause(); video.currentTime = 0; } }

  if (failed === 'not-found') return <main className="work-detail-state"><p>404 / CREATOR SIGNAL LOST</p><h1>CREATOR<br />NOT FOUND.</h1><Link href="/creators">RETURN TO CREATORS ↗</Link></main>;
  if (failed === 'unavailable') return <main className="work-detail-state" role="alert"><p>크리에이터를 불러오지 못했습니다. 연결을 확인하고 다시 시도해주세요.</p><button onClick={() => { setFailed(null); setRetry(value => value + 1); }}>다시 불러오기</button><Link href="/creators">RETURN TO CREATORS ↗</Link></main>;
  if (!profile) return <main className="work-detail-state"><p>BOTTOPIA / RECEIVING PROFILE</p><h1>LOADING<br />CREATOR...</h1></main>;

  const links = socialLinks(profile).flatMap(([label, url]) => url ? [[label, url] as const] : []);
  return <main className="creator-profile-shell">

    <section className="creator-profile-hero">
      <div className="creator-avatar-badged"><CreatorAvatar className="creator-profile-avatar" handle={profile.handle} name={profile.displayName} /><CreatorBadge role={profile.role} /></div>
      <div className="creator-profile-title"><h1>{profile.displayName}</h1><span>@{profile.handle}</span></div>
      <div className="creator-profile-bio"><p>{profile.bio || '작품과 제작 과정을 공개하는 BOTTOPIA 크리에이터입니다.'}</p>{profile.availableForWork && <div className="creator-profile-availability"><span className="creator-availability">의뢰 가능</span></div>}<dl><div><dt>BASE</dt><dd>{profile.location || '—'}</dd></div><div><dt>TOOLS</dt><dd>{profile.tools || '—'}</dd></div><div><dt>WORKS</dt><dd>{works.length}</dd></div></dl>{links.length > 0 && <nav className="creator-social-links" aria-label="Creator social links">{links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}</nav>}</div>
      {profile.contactEmail && <a className="creator-contact-email" href={`mailto:${encodeURIComponent(profile.contactEmail)}`}>이메일로 연락하기 ↗<span>{profile.contactEmail}</span></a>}
    </section>
    <section className="creator-work-index"><header><p>PUBLIC WORK ARCHIVE</p><span>{works.length} WORKS</span></header>{works.length === 0 ? <div className="creator-empty"><span>00 / WAITING FOR WORK</span><h2>아직 공개된 작품이 없습니다.</h2></div> : <div className="creator-work-grid">{works.map((work) => <article key={work.id}><Link className="creator-work-media" href={`/works/${work.id}`} onMouseEnter={(event) => play(event.currentTarget)} onMouseLeave={(event) => stop(event.currentTarget)} onFocus={(event) => play(event.currentTarget)} onBlur={(event) => stop(event.currentTarget)}>{work.videoUrl ? <PreviewVideo src={work.previewUrl ?? work.videoUrl} poster={work.posterUrl ?? undefined} /> : <span className="media-placeholder" />}<i>{work.workType}</i><b>OPEN PROCESS ↗</b></Link><div><span>{work.category}</span><h2>{work.title}</h2><p>{work.summary}</p></div></article>)}</div>}</section>
  </main>;
}
