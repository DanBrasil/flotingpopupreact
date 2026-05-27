// ============================================================
//  PictureInPicture - biblioteca React drop-in
//  Coloca qualquer conteudo numa janela flutuante always-on-top
//  usando a API Document Picture-in-Picture do navegador.
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Hook que controla uma janela picture-in-picture.
 * Use quando precisar de controle fino (abrir/fechar manualmente,
 * saber se a janela esta aberta, etc).
 *
 * @returns {{
 *   pipWindow: Window | null,
 *   isOpen: boolean,
 *   isSupported: boolean,
 *   open: (options?: { width?: number, height?: number }) => Promise<Window>,
 *   close: () => void
 * }}
 */
export function usePictureInPicture() {
  const [pipWindow, setPipWindow] = useState(null);

  const isSupported =
    typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  const open = useCallback(
    async ({ width = 400, height = 300 } = {}) => {
      if (!isSupported) {
        throw new Error(
          'Document Picture-in-Picture nao e suportado neste navegador. ' +
          'Use Chrome 116+, Edge, Brave ou Opera.'
        );
      }
      const win = await window.documentPictureInPicture.requestWindow({
        width,
        height,
      });

      // Replica as folhas de estilo da pagina principal pra janela PiP
      // (sem isso o conteudo perde todo o CSS)
      copyStylesTo(win);

      win.addEventListener('pagehide', () => setPipWindow(null));
      setPipWindow(win);
      return win;
    },
    [isSupported]
  );

  const close = useCallback(() => {
    if (pipWindow) {
      pipWindow.close();
      setPipWindow(null);
    }
  }, [pipWindow]);

  return {
    pipWindow,
    isOpen: !!pipWindow,
    isSupported,
    open,
    close,
  };
}

/**
 * Componente declarativo. Renderiza `children` dentro de uma janela
 * flutuante quando `isOpen` for true.
 *
 * <PictureInPicture isOpen={open} onClose={() => setOpen(false)}>
 *   <MeuPlayerDeVideo />
 * </PictureInPicture>
 */
export function PictureInPicture({
  isOpen,
  onClose,
  width = 400,
  height = 300,
  children,
}) {
  const { pipWindow, open, close } = usePictureInPicture();
  const lastIsOpen = useRef(false);
  // Ref para sempre chamar a versão mais recente de onClose sem colocá-la
  // nas deps dos efeitos — evita re-execuções a cada re-render do pai.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Diferencia "janela ainda abrindo (pipWindow=null)" de "janela foi aberta
  // e depois fechou (pipWindow voltou a null)" — só chama onClose no segundo caso.
  const hadPipWindowRef = useRef(false);

  useEffect(() => {
    const wasOpen = lastIsOpen.current;
    lastIsOpen.current = isOpen;

    if (isOpen && !wasOpen && !pipWindow) {
      open({ width, height }).catch((err) => {
        console.error('[PictureInPicture]', err);
        onCloseRef.current?.();
      });
    } else if (!isOpen && pipWindow) {
      close();
    }
  }, [isOpen, pipWindow, open, close, width, height]);

  // Detecta fechamento externo (botão X do SO) via mudança de pipWindow→null.
  // usePictureInPicture já seta pipWindow=null no pagehide; aqui só avisamos o pai.
  useEffect(() => {
    if (!pipWindow) {
      if (hadPipWindowRef.current) onCloseRef.current?.();
      hadPipWindowRef.current = false;
      return;
    }
    hadPipWindowRef.current = true;
  }, [pipWindow]);

  if (!pipWindow) return null;
  return createPortal(children, pipWindow.document.body);
}

// ------------------------------------------------------------
//  Helper: replica CSS da pagina principal para a janela PiP
// ------------------------------------------------------------
function copyStylesTo(targetWindow) {
  [...document.styleSheets].forEach((sheet) => {
    try {
      const cssRules = [...sheet.cssRules].map((r) => r.cssText).join('');
      const style = targetWindow.document.createElement('style');
      style.textContent = cssRules;
      targetWindow.document.head.appendChild(style);
    } catch (e) {
      // CORS pode bloquear acesso direto - usa link em vez disso
      if (sheet.href) {
        const link = targetWindow.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        targetWindow.document.head.appendChild(link);
      }
    }
  });

  // Replica tambem o estilo computado do body (cor de fundo, fonte)
  const bodyStyle = window.getComputedStyle(document.body);
  targetWindow.document.body.style.background = bodyStyle.background;
  targetWindow.document.body.style.color = bodyStyle.color;
  targetWindow.document.body.style.fontFamily = bodyStyle.fontFamily;
  targetWindow.document.body.style.margin = '0';
}
