// The app's side of the preloader in index.html. After the first load, and on pages without 3D, there is none.
const loader = () => (typeof window === 'undefined' ? undefined : window.texasLoader)

export const isLoading = () => !!loader()
export const loaderStep = (share) => loader()?.step(share)
export const loaderDone = () => loader()?.done()
