import { use, type ReactNode } from 'react';
import { createFromReadableStream } from 'react-server-dom-parcel/client.edge';
import { renderToReadableStream } from 'react-dom/server.edge';
import { SSRContext } from 'navigation-react';
import { injectRSCPayload } from 'rsc-html-stream/server';

export async function renderHTML(rscStream: ReadableStream<Uint8Array>, bootstrapScriptContent: string, formState?: any) {
  const [rscStream1, rscStream2] = rscStream.tee();
  let payload: Promise<{app: ReactNode}>;
  function SsrRoot() {
    payload ??= createFromReadableStream<{app: ReactNode}>(rscStream1);
    return use(payload).app;
  }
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
      const id = failed.get(error);
      if (!id || ssrErrors.has(id)) throw error;
      ssrErrors.set(id, error);
      return render();
    }
  };
  const htmlStream = await render();
  return {htmlStream: htmlStream.pipeThrough(injectRSCPayload(rscStream2)), status: ssrErrors.size ? 500 : 200};
}
