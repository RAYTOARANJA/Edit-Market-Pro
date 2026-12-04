"use client";

import React from "react";

type Props = {
  url: string;
  title?: string;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
};

function getEmbedUrl(raw: string, autoPlay: boolean, muted: boolean, controls: boolean) {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let embed = "";
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      if (id) embed = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id);
    } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const id = url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1];
      if (id) embed = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id);
    } else if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
      if (id) embed = "https://player.vimeo.com/video/" + encodeURIComponent(id);
    } else if (host === "dailymotion.com" || host === "dai.ly") {
      const id = host === "dai.ly" ? url.pathname.slice(1) : url.pathname.match(/\/video\/([^_/?]+)/)?.[1];
      if (id) embed = "https://www.dailymotion.com/embed/video/" + encodeURIComponent(id);
    }
    if (!embed) return null;
    const result = new URL(embed);
    if (autoPlay) result.searchParams.set("autoplay", "1");
    if (muted) result.searchParams.set("mute", "1");
    if (!controls) result.searchParams.set("controls", "0");
    if (!autoPlay) result.searchParams.set("dnt", "1");
    return result.toString();
  } catch {
    return null;
  }
}

export default function MediaPlayer({ url, title = "Video preview", className, controls = true, autoPlay = false, muted = false, loop = false }: Props) {
  if (!url) return null;
  const embed = getEmbedUrl(url, autoPlay, muted, controls);
  if (embed) {
    return <iframe
      className={className}
      src={embed}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
    />;
  }
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  return <video
    className={className}
    src={parsed.toString()}
    controls={controls}
    autoPlay={autoPlay}
    muted={muted}
    loop={loop}
    playsInline
    preload="metadata"
    aria-label={title}
  />;
}
