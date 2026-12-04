"use client";
import { useState } from "react";
import { ArrowRight, BookmarkCheck } from "lucide-react";
import Link from "next/link";

export default function AddToLibrary({slug}:{slug:string}) {
  const [added,setAdded]=useState(false);
  const add=()=>{const list:string[]=JSON.parse(localStorage.getItem("emp-library")||"[]");if(!list.includes(slug))localStorage.setItem("emp-library",JSON.stringify([...list,slug]));setAdded(true);};
  return <div className="detail-actions"><button className="btn btn-primary" onClick={add}>{added?<><BookmarkCheck size={16}/> Added to library</>:<>Add to my library <ArrowRight size={15}/></>}</button><Link href="/login" className="btn btn-secondary">Sign in</Link></div>;
}