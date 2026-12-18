import { startTransition } from 'react';
import ReactDOM from 'react-dom/client';
import { createFromReadableStream, setServerCallback, createServerReference, createFromFetch, createTemporaryReferenceSet, encodeReply } from '@vitejs/plugin-rsc/browser';
import { rscStream } from 'rsc-html-stream/client';
import { BundlerContext, createFetchRSC } from 'navigation-react';

const fetchRSC = createFetchRSC({createFromFetch, createTemporaryReferenceSet, encodeReply});
const initialPayload = await createFromReadableStream<any>(rscStream);
const bundler = {
    fetchRSC,
    onHmrReload: (hmrReload: () => void) => {
        import.meta.hot?.on("rsc:update", hmrReload);
        return () => import.meta.hot?.off("rsc:update", hmrReload);
    },
    setServerCallback,
    createServerReference
};

startTransition(() => {
    ReactDOM.hydrateRoot(document, (
        <BundlerContext.Provider value={bundler}>
            {initialPayload.app}
        </BundlerContext.Provider>
    ), {formState: initialPayload.formState});
});
