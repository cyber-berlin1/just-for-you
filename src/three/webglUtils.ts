export function isSoftwareRendererContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined
): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export function createAfterDrawPacer(
  gl: WebGLRenderingContext | WebGL2RenderingContext
): (cb: () => void) => () => void {
  const isWebGL2 =
    typeof WebGL2RenderingContext !== 'undefined' &&
    gl instanceof WebGL2RenderingContext;

  return (cb: () => void) => {
    let cancelled = false;
    let timerId = 0;

    if (!isWebGL2) {
      timerId = window.setTimeout(() => {
        if (!cancelled) cb();
      }, 80);
      return () => {
        cancelled = true;
        window.clearTimeout(timerId);
      };
    }

    const gl2 = gl as WebGL2RenderingContext;
    let sync: WebGLSync | null = null;
    try {
      sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
    } catch {
      sync = null;
    }

    if (!sync) {
      timerId = window.setTimeout(() => {
        if (!cancelled) cb();
      }, 80);
      return () => {
        cancelled = true;
        window.clearTimeout(timerId);
      };
    }

    const startedAt = performance.now();
    const poll = () => {
      if (cancelled) {
        if (sync) {
          try {
            gl2.deleteSync(sync);
          } catch {
            // ignore
          }
          sync = null;
        }
        return;
      }

      let status: number = gl2.ALREADY_SIGNALED;
      try {
        status = sync ? gl2.clientWaitSync(sync, 0, 0) : gl2.ALREADY_SIGNALED;
      } catch {
        status = gl2.WAIT_FAILED;
      }

      // Safety cap (250ms) so quirky PC drivers never hang waiting on a fence
      if (
        status === gl2.TIMEOUT_EXPIRED &&
        performance.now() - startedAt < 250
      ) {
        timerId = window.setTimeout(poll, 4);
      } else {
        if (sync) {
          try {
            gl2.deleteSync(sync);
          } catch {
            // ignore
          }
          sync = null;
        }
        timerId = window.setTimeout(() => {
          if (!cancelled) cb();
        }, 80);
      }
    };

    timerId = window.setTimeout(poll, 4);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (sync) {
        try {
          gl2.deleteSync(sync);
        } catch {
          // ignore
        }
        sync = null;
      }
    };
  };
}
