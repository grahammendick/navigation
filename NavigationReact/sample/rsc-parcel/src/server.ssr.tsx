import { use, type ReactNode } from 'react';
import { createFromReadableStream } from 'react-server-dom-parcel/client.edge';
import { renderToReadableStream } from 'react-dom/server.edge';
import { injectRSCPayload } from 'rsc-html-stream/server';

export async function renderHTML(rscStream: ReadableStream<Uint8Array>, bootstrapScriptContent: string, formState?: any) {
  const [rscStream1, rscStream2] = rscStream.tee();
  let payload: Promise<{app: ReactNode}>;
  function SsrRoot() {
    payload ??= createFromReadableStream<{app: ReactNode}>(rscStream1);
    return use(payload).app;
  }
  const htmlStream = await renderToReadableStream(<SsrRoot />, {
    bootstrapScriptContent,
    formState,
  });
  return htmlStream.pipeThrough(injectRSCPayload(rscStream2));
}
