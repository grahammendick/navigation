'use client-entry';
import { startTransition } from 'react';
import ReactDOM from 'react-dom/client';
import { createFromReadableStream, setServerCallback, createServerReference, createFromFetch, createTemporaryReferenceSet, encodeReply } from 'react-server-dom-parcel/client';
import { rscStream } from 'rsc-html-stream/client';
import { BundlerContext, createFetchRSC } from 'navigation-react';

const fetchRSC = createFetchRSC({createFromFetch, createTemporaryReferenceSet, encodeReply});
const bundler = {
    fetchRSC,
    onHmrReload: (hmrReload: () => void) => {
        const onHmrReload = (e: any) => {
            e.preventDefault();
            hmrReload();
        };
        window.addEventListener('parcelhmrreload', onHmrReload);
        return () => window.removeEventListener('parcelhmrreload', onHmrReload);
    },
    setServerCallback,
    createServerReference: (id: string) => createServerReference(id.substring(0, id.lastIndexOf('#')), id.substring(id.lastIndexOf('#') + 1))
};

createFromReadableStream<any>(rscStream).then(({app, formState}) => {
    startTransition(() => {
        ReactDOM.hydrateRoot(document, (
            <BundlerContext.Provider value={bundler}>
                {app}
            </BundlerContext.Provider>
        ), {formState});
    });
});
