import { useRef, useState } from 'react';
import { useVoyage } from './useVoyage.js';
import { craft, email, github, linkedin, more, path, projects } from './content.js';

const base = import.meta.env.BASE_URL;
const ext = { target: '_blank', rel: 'noreferrer' };

export default function App() {
  const { canvas, mode, enter } = useVoyage();
  return (
    <div className={`page ${mode}`}>
      <a className="skip" href="#work">Skip to the work</a>
      <canvas ref={canvas} className="world" aria-hidden="true" />
      <Nav />
      <main>
        <Hero />
        <Craft />
        <Work />
        <Path />
        <About />
        <Contact onSend={() => enter.current()} />
      </main>
    </div>
  );
}

function Nav() {
  return (
    <header className="nav">
      <a className="mark" href="#home" aria-label="Rana Fathi, back to the top">&lt;rana /&gt;</a>
      <nav aria-label="Main">
        <a href="#skills">Skills</a>
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a className="talk" href="#contact">Let’s talk</a>
      </nav>
      <span className="line" aria-hidden="true">Ln 1</span>
    </header>
  );
}

function Hero() {
  return (
    <section id="home" className="hero">
      <h1>Rana Fathi</h1>
      <div className="hero-foot">
        <p className="lead">I design it, then I code it.</p>
        <div>
          <p>I’m a React and Node developer and a UI/UX designer. Go on, press a key.</p>
          <p className="actions">
            <a className="btn" href="#work">See the work</a>
            <a className="btn quiet" href="#contact">Get in touch</a>
          </p>
        </div>
      </div>
    </section>
  );
}

function Craft() {
  return (
    <section id="skills" className="craft" aria-label="Skills">
      {craft.map((s) => (
        <article key={s.verb} className="step">
          <div className="panel">
            <p className="verb">{s.verb}</p>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <ul className="skills">{s.skills.map((k) => <li key={k}>{k}</li>)}</ul>
          </div>
        </article>
      ))}
    </section>
  );
}

function Work() {
  return (
    <section id="work" className="work" aria-label="Work">
      {projects.map((p, i) => (
        <article key={p.name} className="project">
          <div className="panel">
            {i === 0 && <p className="intro">Seven live products</p>}
            <img className="flat-shot" src={p.shot} alt="" loading="lazy" width="1280" height="800" />
            <h2>{p.name}</h2>
            <p className="kind">{p.kind}</p>
            <p>{p.text}</p>
            <p className="role">{p.role}</p>
            <a className="btn" href={p.url} {...ext}>Visit {p.url.replace('https://', '')}</a>
            {p.gated && <p className="note">Opens with a demo login. <a href="#contact">Ask me for access.</a></p>}
          </div>
        </article>
      ))}
    </section>
  );
}

function Path() {
  return (
    <section id="path" className="path">
      <div className="wrap">
        <div className="more">
          <h2>Also in the Salis family</h2>
          <ul>
            {more.map(([name, what, url]) => (
              <li key={name}><a href={url} {...ext}><strong>{name}</strong><span>{what}</span></a></li>
            ))}
          </ul>
        </div>
        <h2 className="big">Where I’ve worked and studied</h2>
        <div className="jobs">
          {path.map((j) => (
            <article key={j.what}>
              <p className="when">{j.when}</p>
              <h3>{j.what}</h3>
              <p className="role">{j.role}</p>
              <ul>{j.points.map((x) => <li key={x}>{x}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className="study">
          <article>
            <p className="gpa">3.69</p>
            <div><h3>Bachelor of Computer Science</h3><p>Alexandria University, graduated with a 3.69 CGPA</p></div>
          </article>
          <article>
            <div><h3>Full-Stack Web Development Diploma</h3><p>Route Academy</p></div>
          </article>
        </div>
      </div>
    </section>
  );
}

function About() {
  const card = useRef(null);
  const tilt = (e) => {
    if (e.pointerType === 'touch') return;
    const r = card.current.getBoundingClientRect();
    card.current.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
    card.current.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  };
  const rest = () => { card.current.style.setProperty('--rx', '0deg'); card.current.style.setProperty('--ry', '0deg'); };
  return (
    <section id="about" className="about">
      <div className="wrap">
        <div className="portrait" onPointerMove={tilt} onPointerLeave={rest}>
          <div ref={card} className="arch">
            <img src={`${base}rana-standing.webp`} alt="Rana Fathi standing beside a pool in a dark coat and headscarf" loading="lazy" width="1000" height="1245" />
          </div>
        </div>
        <div className="words">
          <h2 className="big">Hire one person, get the designer and the developer.</h2>
          <p>I’m Rana. I care about how a product looks and how it holds up, and I don’t think those are two different jobs.</p>
          <dl>
            <div><dt>It looks premium</dt><dd>Precise, responsive interfaces, designed for the screen they’re used on.</dd></div>
            <div><dt>It works</dt><dd>A backend that scales, fast APIs and secure authentication.</dd></div>
            <div><dt>It ships</dt><dd>Seven products live today, from fashion to healthcare.</dd></div>
            <div><dt>It earns its place</dt><dd>Code exists to solve problems and make money. I build with both in mind.</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}

function Contact({ onSend }) {
  const [copied, setCopied] = useState(false);
  const send = (e) => {
    e.preventDefault();
    onSend();
    const d = new FormData(e.currentTarget);
    const q = (s) => encodeURIComponent(s);
    window.location.href = `mailto:${email}?subject=${q(`Project enquiry from ${d.get('name')}`)}&body=${q(`${d.get('message')}\n\n${d.get('name')}`)}`;
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.location.href = `mailto:${email}`; }
  };
  return (
    <section id="contact" className="contact">
      <div className="wrap">
        <div>
          <h2 className="big">Your idea is one Enter away.</h2>
          <form onSubmit={send}>
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" autoComplete="name" required />
            <label htmlFor="message">What you need</label>
            <textarea id="message" name="message" rows="4" required />
            <button className="btn" type="submit">Write the email</button>
            <p className="note">Opens in your mail app, ready to send.</p>
          </form>
        </div>
      </div>
      <footer>
        <button type="button" onClick={copy} aria-live="polite">{copied ? 'Email copied' : email}</button>
        <a href={linkedin} {...ext}>LinkedIn</a>
        <a href={github} {...ext}>GitHub</a>
        <span>© {new Date().getFullYear()} Rana Fathi</span>
      </footer>
    </section>
  );
}
