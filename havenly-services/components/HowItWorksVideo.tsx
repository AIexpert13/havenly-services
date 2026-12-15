"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const scenes = [
  {
    number: "01",
    title: "Tell us what your home needs",
    copy: "From a freshen-up to a repair, choose the service that suits your home.",
    narration: "Need a hand around the house? With Havenly, getting started is simple. Choose the home service you need, from cleaning and gardening to plumbing and repairs.",
    symbol: "⌂",
    tag: "A little help starts here",
  },
  {
    number: "02",
    title: "Share a few details",
    copy: "Choose a date, a time and how long you think the job will take.",
    narration: "Next, tell us a little about the job. Choose a date and preferred time, add the details, and let us know how long you think the work may take.",
    symbol: "✎",
    tag: "Your request, your way",
  },
  {
    number: "03",
    title: "Find the right professional",
    copy: "See approved professionals who offer your service and match your requested availability.",
    narration: "We'll show you approved professionals who offer that service and whose listed availability matches your request. You can review the details and choose who you'd like to contact.",
    symbol: "✳",
    tag: "The right help for the job",
  },
  {
    number: "04",
    title: "Keep everything in one place",
    copy: "Track your appointment and manage updates from your Havenly dashboard.",
    narration: "Once you've sent your booking request, keep track of it in your Havenly dashboard. You can manage your appointment and stay up to date as things progress. Havenly. Thoughtful care for the place you call home.",
    symbol: "♡",
    tag: "Feel more at home",
  },
];

export default function HowItWorksVideo() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voiceLabel, setVoiceLabel] = useState("British English narration");
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!playing || paused) return;
    if (!("speechSynthesis" in window)) {
      const fallback = window.setTimeout(() => {
        if (sceneIndex === scenes.length - 1) setPlaying(false);
        else setSceneIndex((current) => current + 1);
      }, 6500);
      return () => window.clearTimeout(fallback);
    }

    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(scenes[sceneIndex].narration);
    const voices = synth.getVoices();
    const britishVoice = voices.find((voice) => voice.lang.toLowerCase() === "en-gb")
      || voices.find((voice) => voice.lang.toLowerCase().startsWith("en-gb"))
      || voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
    if (britishVoice) {
      utterance.voice = britishVoice;
      setVoiceLabel(britishVoice.lang.toLowerCase().startsWith("en-gb") ? "British English voice" : "English voice available on this device");
    } else {
      setVoiceLabel("British English requested, device voice used");
    }
    utterance.rate = 0.94;
    utterance.pitch = 1;
    utterance.volume = 1;
    utteranceRef.current = utterance;
    utterance.onend = () => {
      if (sceneIndex === scenes.length - 1) setPlaying(false);
      else setSceneIndex((current) => current + 1);
    };
    utterance.onerror = () => {
      if (sceneIndex === scenes.length - 1) setPlaying(false);
      else setSceneIndex((current) => current + 1);
    };
    synth.cancel();
    synth.speak(utterance);
    return () => {
      synth.cancel();
    };
  }, [playing, paused, sceneIndex]);

  useEffect(() => () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const start = () => {
    if (sceneIndex === scenes.length - 1 && !playing) setSceneIndex(0);
    setPaused(false);
    setPlaying(true);
  };

  const togglePause = () => {
    if (!("speechSynthesis" in window)) {
      setPaused((value) => !value);
      return;
    }
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const restart = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSceneIndex(0);
    setPaused(false);
    setPlaying(true);
  };

  const scene = scenes[sceneIndex];

  return (
    <main className="how-video-page">
      <header className="how-video-header">
        <Link href="/" className="how-video-brand"><span>⌂</span> havenly.</Link>
        <Link href="/" className="how-video-back">← Back to home</Link>
      </header>
      <section className="how-video-intro">
        <span className="havenly-eyebrow">HOW HAVENLY WORKS</span>
        <h1>Home help, made <em>simple.</em></h1>
        <p>In just a couple of minutes, see how Havenly helps you find the right support for your home.</p>
      </section>
      <section className="how-video-player" aria-label="Havenly explainer video">
        <div className="how-video-scene" key={scene.number}>
          <div className="how-video-scene-top"><span>HAVENLY / A SIMPLE WAY TO GET HELP</span><span>{scene.number} / 04</span></div>
          <div className="how-video-art">
            <div className="how-video-orbit orbit-one"></div>
            <div className="how-video-orbit orbit-two"></div>
            <div className="how-video-house">
              <div className="how-video-roof"></div>
              <div className="how-video-house-body">
                <div className="how-video-window"></div><div className="how-video-door"></div><div className="how-video-window second"></div>
              </div>
            </div>
            <div className="how-video-scene-symbol">{scene.symbol}</div>
            <div className="how-video-floating-note"><span>{scene.tag}</span><b>✓</b></div>
          </div>
          <div className="how-video-scene-copy">
            <span>STEP {scene.number}</span>
            <h2>{scene.title}</h2>
            <p>{scene.copy}</p>
          </div>
          <div className="how-video-progress" aria-label={`Step ${sceneIndex + 1} of 4`}>
            {scenes.map((item, index) => <span key={item.number} className={index <= sceneIndex ? "is-complete" : ""}></span>)}
          </div>
        </div>
        <div className="how-video-controls">
          <div className="how-video-control-buttons">
            {!playing ? (
              <button className="how-video-play" onClick={start}>▶ <span>{sceneIndex === scenes.length - 1 ? "Play again" : "Play the short"}</span></button>
            ) : (
              <button className="how-video-play" onClick={togglePause}>{paused ? "▶" : "Ⅱ"} <span>{paused ? "Resume" : "Pause"}</span></button>
            )}
            <button className="how-video-restart" onClick={restart} aria-label="Restart video">↺</button>
          </div>
          <div className="how-video-voice"><span className="how-video-sound">♫</span><span><strong>Voice-over</strong><small>{voiceLabel}</small></span></div>
        </div>
        <p className="how-video-transcript"><strong>Narration:</strong> {scene.narration}</p>
        {!supported && <p className="how-video-note">Audio narration is not supported by this browser. The visual guide will still play through each step.</p>}
      </section>
      <section className="how-video-next">
        <div><span className="havenly-eyebrow">READY WHEN YOU ARE</span><h2>A little help can make a big difference.</h2><p>Choose a service and tell us what you need. We'll guide you through the next steps.</p></div>
        <Link href="/book-service" className="how-video-cta">Explore home services <span>→</span></Link>
      </section>
      <footer className="how-video-footer"><span>© {new Date().getFullYear()} Havenly Services</span><Link href="/">havenly.</Link></footer>
    </main>
  );
}
