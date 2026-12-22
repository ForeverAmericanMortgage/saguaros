"use client";
import {useEffect,useState} from 'react';
import s from './pilot.module.css';
import { markLightLogo } from '../light-logo';
export default function PublicTeamLogo({url,name,large=false}:{url?:string;name:string;large?:boolean}) {
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[url]);
 return <div className={`${s.publicLogo} ${large?s.publicLogoLarge:''}`}>
 {url&&!failed ? <img src={url} alt={`${name} logo`} loading="lazy" onLoad={e=>markLightLogo(e.currentTarget)} onError={()=>setFailed(true)} /> : <span aria-hidden="true">{name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()}</span>}
 </div>;
}
