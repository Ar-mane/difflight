/** For an address: a name can hold a space, a # or a %. */
export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');
