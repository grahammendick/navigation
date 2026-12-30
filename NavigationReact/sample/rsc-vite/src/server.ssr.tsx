import { use, type ReactNode } from 'react';
import { createFromReadableStream, getClientEntryUrl } from '@vitejs/plugin-rsc/ssr';
import { renderToReadableStream } from 'react-dom/server.edge';
import { SSRContext } from 'navigation-react';
import { injectRSCPayload } from 'rsc-html-stream/server';

export async function renderHTML(
  rscStream: ReadableStream<Uint8Array>, formState?: any) {
  const [rscStream1, rscStream2] = rscStream.tee();
  let payload: Promise<{app: ReactNode}>;
  function SsrRoot() {
    payload ??= createFromReadableStream<{app: ReactNode}>(rscStream1);
    return use(payload).app;
  }
  const bootstrapScriptContent = `import(${JSON.stringify(getClientEntryUrl())})`;
  const failed = new Map<any, string | undefined>();
  const render = (error: any) => renderToReadableStream(
    <SSRContext.Provider value={error}>
      <SsrRoot />
    </SSRContext.Provider>, {
    bootstrapScriptContent,
    formState,
    onError: (error, {componentStack}) => {
      failed.set(error, componentStack?.match(/SceneView:(\S+)/)?.[1]);
    },
  });
  let htmlStream: ReadableStream<Uint8Array>;
  try {
    htmlStream = await render(null);
  } catch (error) {
    htmlStream = await render(failed.get(error));
  }
  let responseStream: ReadableStream<Uint8Array> = htmlStream;
  responseStream = responseStream.pipeThrough(
    injectRSCPayload(rscStream2),
  );
  return responseStream;
}
