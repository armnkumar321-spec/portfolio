import {useEffect} from 'react'
import { CinematicHero } from './game/CinematicHero'
import { Nav, About, Skills, Projects, OpenSource, Experience, Contact } from './components/Sections'

export default function ClassicApp(){
  useEffect(()=>{
    if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
  },[])
  return <div className="classic-view">
    <Nav/>
    <main><CinematicHero/><Projects/><About/><Skills/><OpenSource/><Experience/><Contact/></main>
  </div>
}
