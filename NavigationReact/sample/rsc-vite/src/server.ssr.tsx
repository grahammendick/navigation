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
  const ssrErrors = new Map<string, any>();
  const render = async (): Promise<ReadableStream<Uint8Array>> => {
    const failed = new Map<any, string | undefined>();
    try {
      return await renderToReadableStream(
        <SSRContext.Provider value={ssrErrors}>
          <SsrRoot />
        </SSRContext.Provider>, {
        bootstrapScriptContent,
        formState,
        onError: (error, {componentStack}) => {
          console.error(error);
          failed.set(error, componentStack?.match(/SceneView:(\S+)/)?.[1]);
        },
      });
    } catch (error) {
      const name = failed.get(error);
      if (!name || ssrErrors.has(name)) throw error;
      ssrErrors.set(name, error);
      return render();
    }
  };
  const htmlStream = await render();
  let responseStream: ReadableStream<Uint8Array> = htmlStream;
  responseStream = responseStream.pipeThrough(
    injectRSCPayload(rscStream2),
  );
  return responseStream;
}
