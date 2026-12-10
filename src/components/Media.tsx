import type {Media} from '../media';

export function Photo({image, alt, eager = false, sizes}: {image: Media; alt: string; eager?: boolean; sizes?: string}) {
  return <img src={image.src} alt={alt} width={image.width} height={image.height} sizes={sizes}
    loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined} />;
}

/** Desktop and portrait cuts of the same scene. */
export function Picture({cuts, alt, eager = false}: {cuts: Media[]; alt: string; eager?: boolean}) {
  const [wide, tall] = cuts;
  return <picture>
    <source media="(max-width: 767px)" srcSet={tall.src + ' ' + tall.width + 'w'} sizes="100vw" width={tall.width} height={tall.height} />
    <source srcSet={wide.src + ' ' + wide.width + 'w'} sizes="100vw" width={wide.width} height={wide.height} />
    <Photo image={wide} alt={alt} eager={eager} />
  </picture>;
}

/** Silent looping scene video. The poster is always present; `motion/video.ts` attaches the file and plays it while visible. */
export function LoopVideo({name, label}: {name: string; label?: string}) {
  // The video itself is decorative (no role on <video>); a described scene keeps its alt as visually hidden text.
  return <>
    <video className="loop-video" data-video={name} poster={'/video/' + name + '-poster.webp'} muted loop playsInline preload="metadata"
      disablePictureInPicture disableRemotePlayback aria-hidden="true" />
    {label && <span className="visually-hidden">{label}</span>}
  </>;
}
