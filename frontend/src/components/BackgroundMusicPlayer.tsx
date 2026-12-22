import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// =============================================================================
// Editable Background Music Configuration
// Adjust speed here (e.g., 0.65, 0.75, 0.85, 1.0).
// =============================================================================
const AUDIO_SRC = "/audio/bg-song.mp3";
const DEFAULT_PLAYBACK_RATE = 0.75; // <-- EDIT SPEED HERE
const PRESERVE_PITCH = true;
const DEFAULT_VOLUME = 0.25; // <-- EDIT VOLUME HERE (0.0 to 1.0)

function applyPlaybackSettings(audio: HTMLAudioElement): void {
  const extended = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
    mozPreservesPitch?: boolean;
  };
  extended.preservesPitch = PRESERVE_PITCH;
  extended.webkitPreservesPitch = PRESERVE_PITCH;
  extended.mozPreservesPitch = PRESERVE_PITCH;
  audio.playbackRate = DEFAULT_PLAYBACK_RATE;
}

/**
 * Minimal ambient music player reading `/audio/bg-song.mp3`.
 * Loops continuously at DEFAULT_PLAYBACK_RATE with natural pitch preserved.
 */
export const BackgroundMusicPlayer: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio(AUDIO_SRC);
    audio.loop = true;
    audio.volume = DEFAULT_VOLUME;
    audio.preload = "auto";
    applyPlaybackSettings(audio);
    audioRef.current = audio;

    console.info(
      `[BackgroundMusicPlayer] Loaded ${AUDIO_SRC} (rate=${DEFAULT_PLAYBACK_RATE}x, preservesPitch=${PRESERVE_PITCH})`
    );

    const removeGestureListeners = () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };

    const handleLoadedMetadata = () => {
      applyPlaybackSettings(audio);
    };

    const handlePlay = () => {
      applyPlaybackSettings(audio);
      setIsPlaying(true);
      removeGestureListeners();
    };

    // Some browsers restore the default rate as the media loops or resumes.
    const handleEnded = () => applyPlaybackSettings(audio);

    const handlePause = () => {
      setIsPlaying(false);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);

    const tryPlay = async () => {
      if (userPausedRef.current) return;
      try {
        applyPlaybackSettings(audio);
        await audio.play();
        removeGestureListeners();
      } catch {
        // Autoplay blocked by browser policy; will retry on first user gesture
      }
    };

    const onFirstGesture = () => {
      if (!userPausedRef.current && audio.paused) {
        void tryPlay();
      }
    };

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture);

    // Attempt soft autoplay on mount
    void tryPlay();

    return () => {
      removeGestureListeners();
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      userPausedRef.current = false;
      try {
        applyPlaybackSettings(audio);
        await audio.play();
      } catch {
        // Ignore playback errors cleanly
      }
    } else {
      userPausedRef.current = true;
      audio.pause();
    }
  };

  return (
    <div className="music-player" role="region" aria-label="Background music">
      <button
        type="button"
        className="music-pill"
        onClick={togglePlay}
        aria-label={isPlaying ? "Pause background music" : "Play background music"}
        aria-pressed={isPlaying}
        title={isPlaying ? "Pause cozy music" : "Play cozy music"}
      >
        {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        <span
          className={`sound-wave ${isPlaying ? "sound-wave--playing" : ""}`}
          aria-hidden="true"
        >
          <span />
          <span />
          <span />
        </span>
        <span>{isPlaying ? "Pause" : "Music"}</span>
      </button>
    </div>
  );
};
