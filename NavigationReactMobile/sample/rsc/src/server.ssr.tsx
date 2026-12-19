import { use, type ReactNode } from 'react';
import { createFromReadableStream, getClientEntryUrl } from '@vitejs/plugin-rsc/ssr';
import { renderToReadableStream } from 'react-dom/server.edge';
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
  const htmlStream = await renderToReadableStream(<SsrRoot />, {
    bootstrapScriptContent,
    formState,
  });
  let responseStream: ReadableStream<Uint8Array> = htmlStream;
  responseStream = responseStream.pipeThrough(
    injectRSCPayload(rscStream2),
  );
  return responseStream;
}
