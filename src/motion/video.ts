/**
 * Looping scene videos (`<video data-video="name">`). Plain file URLs only.
 * The source is chosen once (mobile cut under 768 px, WebM where supported) and attached when the
 * video is within a screen of the viewport; it plays only while on screen. The poster stays up until
 * the first frame plays, and stays for good if the file fails or the browser refuses autoplay.
 */
export function videoMotion(root: ParentNode = document): () => void {
  const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video[data-video]'));
  const mobile = matchMedia('(max-width: 767px)').matches;
  const disposers: (() => void)[] = [];

  videos.forEach(video => {
    const name = video.dataset.video!;
    const webm = !mobile && video.canPlayType('video/webm; codecs="vp9"') !== '';
    const src = '/video/' + name + (mobile ? '-mobile.mp4' : webm ? '.webm' : '.mp4');
    let attached = false;
    let onScreen = false;
    video.muted = true;
    video.defaultMuted = true;

    const failed = () => video.classList.remove('playing');
    const playing = () => video.classList.add('playing');
    const sync = () => {
      if (!attached) return;
      if (onScreen) video.play().catch(failed);
      else video.pause();
    };
    video.addEventListener('playing', playing);
    video.addEventListener('error', failed);

    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || attached) return;
      attached = true;
      video.src = src;
      video.load();
      sync();
    }, {rootMargin: '100% 0px'});
    const seen = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }, {threshold: .05});
    near.observe(video);
    seen.observe(video);

    disposers.push(() => {
      near.disconnect(); seen.disconnect();
      video.removeEventListener('playing', playing);
      video.removeEventListener('error', failed);
      video.pause();
      video.classList.remove('playing');
      video.removeAttribute('src');
      video.load();
    });
  });
  return () => disposers.forEach(dispose => dispose());
}
