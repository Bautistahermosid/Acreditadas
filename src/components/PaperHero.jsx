import { useEffect, useRef, useState } from 'react';

/*
 * Hero interactivo: las letras de "Acreditadas" son papeles 3D que se
 * despliegan al entrar, se arrugan al pasar el mouse, al hacer click,
 * al arrastrarlas y al scrollear. Si no hay WebGL se muestra el video.
 */
export default function PaperHero() {
  const stageRef = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | fallback

  useEffect(() => {
    let disposed = false;
    let hero = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('./paperHero/scene.js')
      .then(({ createPaperHero }) => createPaperHero(stageRef.current, { reducedMotion }))
      .then((h) => {
        if (disposed) { h.dispose(); return; }
        hero = h;
        setStatus('ready');
      })
      .catch((err) => {
        console.warn('PaperHero: sin WebGL, uso el video', err);
        if (!disposed) setStatus('fallback');
      });

    return () => {
      disposed = true;
      hero?.dispose();
    };
  }, []);

  return (
    <section className="video-hero paper-hero" aria-label="Intro Acreditadas">
      <h1 className="sr-only">Acreditadas</h1>
      {status === 'fallback' ? (
        <video autoPlay muted loop playsInline>
          <source src="/Acreditadas_animacion.mp4" type="video/mp4" />
        </video>
      ) : (
        <div
          ref={stageRef}
          className={`paper-hero-stage${status === 'ready' ? ' is-ready' : ''}`}
          aria-hidden="true"
        />
      )}
      <div className="scroll-cta">
        <span>Scrollear</span>
        <div className="scroll-cta-arrow" />
      </div>
    </section>
  );
}
