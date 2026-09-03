export default function debug(verbose, ...args) {
  if (verbose === true) {
    console.debug(...args);
  }
}