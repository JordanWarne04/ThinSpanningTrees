// The browser entry owns a Web Worker; callers must terminate it when finished.
export async function createSolver() {
  const { default: GLPK } = await import('glpk.js')
  return GLPK()
}
