"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";

const software = [
  { name: "After Effects", slug: "after-effects", tag: "MOTION & VFX", image: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=900&q=85" },
  { name: "Premiere Pro", slug: "premiere-pro", tag: "VIDEO EDITING", image: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=900&q=85" },
  { name: "DaVinci Resolve", slug: "davinci-resolve", tag: "COLOR GRADING", image: "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=900&q=85" },
  { name: "Final Cut Pro", slug: "final-cut-pro", tag: "POST PRODUCTION", image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=900&q=85" },
  { name: "LUTs", tag: "COLOR PRESETS", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85" },
  { name: "Transitions", tag: "CREATIVE EFFECTS", image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85" },
  { name: "Motion Graphics", tag: "ANIMATION", image: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=900&q=85" },
  { name: "Templates", tag: "READY TO CREATE", image: "https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=900&q=85" }
];

export default function ExploreSoftwareCarousel() {
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: number) => rail.current?.scrollBy({ left: direction * 330, behavior: "smooth" });
  return <section className="explore-software">
    <div className="explore-software-heading"><div><span className="explore-kicker">FIND YOUR CREATIVE WORKFLOW</span><h2>Made for your favorite tools.</h2></div>
      <div className="explore-arrows"><button onClick={() => move(-1)} aria-label="Previous software"><ChevronLeft/></button><button onClick={() => move(1)} aria-label="Next software"><ChevronRight/></button></div>
    </div>
    <div className="explore-software-rail" ref={rail}>
      {software.map((item) => <Link className="explore-software-card" href={item.slug ? "/category/"+item.slug : "/marketplace?category="+encodeURIComponent(item.name)} key={item.name} style={{ backgroundImage: "linear-gradient(0deg,rgba(5,5,8,.92),rgba(5,5,8,.05) 78%),url("+item.image+")" }}>
        <span>{item.tag}</span><strong>{item.name}</strong><i>Explore assets <ArrowUpRight size={14}/></i>
      </Link>)}
    </div>
  </section>;
}
