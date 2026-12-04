"use client";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";

export default function AddToLibrary({slug}:{slug:string}) {
  return <div className="detail-actions">
    <Link className="btn btn-primary" href={"/checkout?product="+encodeURIComponent(slug)}>Buy this product <ArrowRight size={15}/></Link>
    <Link href="/login" className="btn btn-secondary"><LockKeyhole size={15}/> Sign in</Link>
  </div>;
}
