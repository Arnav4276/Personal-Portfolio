import { useEffect, useRef, useState } from 'react';
import type { AccentTheme } from '../types/portfolio';
import { InterstellarBackground } from './InterstellarBackground';

interface VideoBackgroundProps {
  reducedMotion: boolean;
  theme: AccentTheme;
}

export function VideoBackground({ reducedMotion, theme }: VideoBackgroundProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const failureReportedRef = useRef(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const reportVideoFailure = (error: unknown) => {
    if (!failureReportedRef.current) {
      failureReportedRef.current = true;
      console.error('Unable to play the portfolio background video.', error);
    }
    setVideoFailed(true);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || videoFailed) return;
    let active = true;

    void video.play().catch((error: unknown) => {
      if (active) reportVideoFailure(error);
    });

    return () => {
      active = false;
      video.pause();
    };
  }, [reducedMotion, videoFailed]);

  if (reducedMotion || videoFailed) {
    return <InterstellarBackground reducedMotion={reducedMotion} theme={theme} />;
  }

  return (
    <div className="video-background-shell" aria-hidden="true">
      <video
        ref={videoRef}
        className="video-background-media"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onError={(event) => reportVideoFailure(event.currentTarget.error)}
      >
        <source src="/videos/space-background.mp4" type="video/mp4" />
      </video>
      <div className="video-background-shade" />
    </div>
  );
}
