/**
 * Maximum-entropy spanning-tree marginal fitting: scaling Held-Karp shadows
 * into the spanning-tree polytope, computing log Z(lambda) and Shannon entropy
 * from the weighted Laplacian eigenvalues, and fitting conductances via convex
 * dual gradient descent. Pure: no Vue, no DOM.
 */
import { EigenvalueDecomposition } from 'ml-matrix'
import { mulberry32 } from './random.ts'
import { effectiveResistances, weightedLaplacian, type EdgeResistance } from './resistance.ts'
import type { WeightedEdge } from './thinness.ts'

export interface TargetEdge {
  u: number
  v: number
  /** Target inclusion probability p_e in (0, 1). */
  target: number
}

export interface FittedEdge extends EdgeResistance {
  target: number
  /** Signed marginal residual q_e(lambda) - p_e. */
  error: number
}

export interface FittingStep {
  iteration: number
  edges: FittedEdge[]
  maxError: number
  rmse: number
  /** Convex dual objective g(gamma) = log Z(exp(gamma)) - sum_e p_e * gamma_e. */
  dualObjective: number
  /** Shannon entropy H(mu_lambda) = log Z(lambda) - sum_e q_e(lambda) * log(lambda_e) (nats). */
  entropy: number
}

export interface FittingResult {
  steps: FittingStep[]
  finalEdges: FittedEdge[]
  converged: boolean
  maxError: number
  entropy: number
}

/**
 * Scale a symmetrized Held-Karp shadow z (whose entries sum to n) by (1 - 1/n)
 * so the target marginals sum to n - 1 and lie strictly inside the spanning-tree polytope.
 */
export function scaleShadowToTreePolytope(n: number, shadow: WeightedEdge[]): TargetEdge[] {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`graph needs at least 2 vertices, got ${n}`)
  }
  const factor = 1 - 1 / n
  return shadow.map(({ u, v, weight }) => ({
    u,
    v,
    target: factor * weight,
  }))
}

/**
 * Compute log Z(lambda) = log(sum_T prod_{e in T} lambda_e) using the weighted
 * Matrix-Tree Theorem: Z(lambda) = (1/n) * prod_{i=2}^n mu_i, where mu_i are
 * the n - 1 positive eigenvalues of L_lambda.
 */
export function logPartitionFunction(n: number, edges: WeightedEdge[]): number {
  const laplacian = weightedLaplacian(n, edges)
  const eig = new EigenvalueDecomposition(laplacian, { assumeSymmetric: true })
  const values = [...eig.realEigenvalues].sort((a, b) => a - b)

  // Drop the single zero eigenvalue (values[0]); all remaining n - 1 must be positive.
  let logDetPrime = 0
  for (let i = 1; i < n; i += 1) {
    const val = values[i]!
    if (val <= 1e-12) {
      throw new RangeError('graph must be connected (Laplacian has multiple zero eigenvalues)')
    }
    logDetPrime += Math.log(val)
  }
  return logDetPrime - Math.log(n)
}

/**
 * Exact Shannon entropy H(mu_lambda) = log Z(lambda) - sum_e q_e(lambda) log(lambda_e)
 * (in nats) of the lambda-random spanning-tree distribution.
 */
export function distributionEntropy(n: number, edges: WeightedEdge[]): number {
  const logZ = logPartitionFunction(n, edges)
  const res = effectiveResistances(n, edges)
  let expectedLogWeight = 0
  for (const edge of res) {
    expectedLogWeight += edge.probability * Math.log(edge.weight)
  }
  return logZ - expectedLogWeight
}

export type FittingMethod = 'gradient' | 'multiplicative'

export interface FitOptions {
  method?: FittingMethod
  maxIterations?: number
  tolerance?: number
  /** Step size eta for gradient descent (default 2.2) or damping alpha for multiplicative scaling (default 0.6). */
  stepSize?: number
  /** Optional PRNG seed for randomised initial log-conductances; omit or 0 for uniform lambda = 1. */
  initSeed?: number
}

/**
 * Fit conductances lambda = exp(gamma) so Kirchhoff marginals q_e(lambda) match
 * the target marginals p_e. Supports two update rules:
 *   - 'gradient':       gamma_e <- gamma_e - eta * (q_e - p_e)
 *   - 'multiplicative': lambda_e <- lambda_e * ((p_e (1 - q_e)) / (q_e (1 - p_e)))^alpha
 * Because scaling all lambdas leaves Pr[T] unchanged, gamma is kept zero-mean.
 */
export function fitMaxEntropyMarginals(
  n: number,
  targets: TargetEdge[],
  options?: FitOptions,
): FittingResult {
  if (!Number.isInteger(n) || n < 2) {
    throw new RangeError(`graph needs at least 2 vertices, got ${n}`)
  }
  if (targets.length < n - 1) {
    throw new RangeError(`need at least ${n - 1} edges to span ${n} vertices`)
  }
  const targetSum = targets.reduce((sum, e) => sum + e.target, 0)
  if (Math.abs(targetSum - (n - 1)) > 1e-3) {
    throw new RangeError(`target marginals must sum to n - 1 = ${n - 1}, got ${targetSum.toFixed(4)}`)
  }

  const method: FittingMethod = options?.method ?? 'gradient'
  const maxIterations = options?.maxIterations ?? 80
  const tolerance = options?.tolerance ?? 1e-6
  const stepSize = options?.stepSize ?? (method === 'multiplicative' ? 0.6 : 2.2)
  const initSeed = options?.initSeed ?? 0

  let gamma: number[]
  if (initSeed > 0) {
    const random = mulberry32(initSeed)
    const raw = targets.map(() => (random() - 0.5) * 2.4)
    const mean = raw.reduce((s, x) => s + x, 0) / raw.length
    gamma = raw.map(x => x - mean)
  }
  else {
    gamma = targets.map(() => 0)
  }

  const steps: FittingStep[] = []
  let converged = false

  for (let iter = 0; iter <= maxIterations; iter += 1) {
    const weighted: WeightedEdge[] = targets.map((t, i) => ({
      u: t.u,
      v: t.v,
      weight: Math.exp(Math.min(18, Math.max(-18, gamma[i]!))),
    }))

    const resistances = effectiveResistances(n, weighted)
    const logZ = logPartitionFunction(n, weighted)

    let maxError = 0
    let sumSq = 0
    let pDotGamma = 0
    let qDotGamma = 0

    const fitted: FittedEdge[] = resistances.map((entry, i) => {
      const target = targets[i]!.target
      const error = entry.probability - target
      const absErr = Math.abs(error)
      if (absErr > maxError) {
        maxError = absErr
      }
      sumSq += error * error
      pDotGamma += target * gamma[i]!
      qDotGamma += entry.probability * gamma[i]!
      return { ...entry, target, error }
    })

    steps.push({
      iteration: iter,
      edges: fitted,
      maxError,
      rmse: Math.sqrt(sumSq / fitted.length),
      dualObjective: logZ - pDotGamma,
      entropy: logZ - qDotGamma,
    })

    if (maxError <= tolerance) {
      converged = true
      break
    }

    if (iter < maxIterations) {
      let nextGamma: number[]
      if (method === 'multiplicative') {
        nextGamma = gamma.map((g, i) => {
          const q = Math.min(1 - 1e-12, Math.max(1e-12, fitted[i]!.probability))
          const p = Math.min(1 - 1e-12, Math.max(1e-12, fitted[i]!.target))
          return g + stepSize * Math.log((p * (1 - q)) / (q * (1 - p)))
        })
      }
      else {
        nextGamma = gamma.map((g, i) => g - stepSize * fitted[i]!.error)
      }
      const mean = nextGamma.reduce((s, x) => s + x, 0) / nextGamma.length
      gamma = nextGamma.map(x => Math.min(18, Math.max(-18, x - mean)))
    }
  }

  const last = steps[steps.length - 1]!
  return {
    steps,
    finalEdges: last.edges,
    converged,
    maxError: last.maxError,
    entropy: last.entropy,
  }
}
