// ============================================================
//  Demo - mostra como usar PictureInPicture e usePictureInPicture
// ============================================================

import { useState, useEffect } from 'react';
import { PictureInPicture, usePictureInPicture } from './PictureInPicture.jsx';

export default function App() {
  return (
    <div className="container">
      <div className="brand">popup-flutuante-react · v0.1</div>
      <h1>
        Qualquer React<br />
        numa <em>janela flutuante</em>.
      </h1>
      <p className="lead">
        Use Document Picture-in-Picture pra renderizar partes do seu app numa janela
        sempre por cima de tudo. Funciona em Chrome 116+, Edge, Brave e Opera.
      </p>

      <SupportWarning />

      <h2><span className="num">01</span>Componente declarativo</h2>
      <DemoDeclarative />

      <h2><span className="num">02</span>Hook imperativo</h2>
      <DemoImperative />
    </div>
  );
}

// ---------- Aviso de suporte do navegador ----------
function SupportWarning() {
  const { isSupported } = usePictureInPicture();
  if (isSupported) return null;
  return (
    <div className="warning">
      ⚠ Seu navegador não suporta Document Picture-in-Picture. Tente Chrome 116+, Edge, Brave ou Opera.
    </div>
  );
}

// ---------- Demo 1: componente declarativo ----------
function DemoDeclarative() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);

  // Contador que continua incrementando mesmo quando esta no PiP
  useEffect(() => {
    const id = setInterval(() => setCount((c) => c + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="panel">
      <div className="panel-label">declarativo</div>
      <p className="lead">
        Envolve o conteúdo num <code>&lt;PictureInPicture&gt;</code> e controla com <code>isOpen</code>.
        Tudo dentro continua sendo React de verdade — estado, hooks, eventos funcionam normalmente.
      </p>

      <PictureInPicture isOpen={open} onClose={() => setOpen(false)} width={320} height={240}>
        <div style={{ padding: 24 }}>
          <div className="counter">{count}</div>
          <div className="counter-label">segundos ao vivo</div>
        </div>
      </PictureInPicture>

      <div className="row">
        <button className="primary" onClick={() => setOpen(!open)}>
          {open ? 'Fechar pop-up' : 'Abrir pop-up'}
          <span className="arrow">{open ? '×' : '↗'}</span>
        </button>
        <button onClick={() => setCount(0)}>
          Resetar contador
          <span className="arrow">↻</span>
        </button>
      </div>
    </div>
  );
}

// ---------- Demo 2: hook imperativo ----------
function DemoImperative() {
  const { open, close, isOpen } = usePictureInPicture();

  const launch = async () => {
    const win = await open({ width: 360, height: 200 });
    // Voce pode manipular a janela diretamente se quiser
    win.document.title = 'Painel flutuante';
  };

  return (
    <div className="panel">
      <div className="panel-label">hook</div>
      <p className="lead">
        Use o hook quando quiser controle manual — abrir programaticamente, manipular a janela
        diretamente, ou integrar com lógica mais complexa.
      </p>
      <pre>
{`const { `}<span className="accent">open</span>{`, `}<span className="accent">close</span>{`, `}<span className="accent">isOpen</span>{` } = usePictureInPicture();

await open({ width: 360, height: 200 });`}
      </pre>
      <div className="row" style={{ marginTop: 16 }}>
        <button className="primary" onClick={launch} disabled={isOpen}>
          Abrir programaticamente
          <span className="arrow">↗</span>
        </button>
        <button onClick={close} disabled={!isOpen}>
          Fechar
          <span className="arrow">×</span>
        </button>
      </div>
    </div>
  );
}
