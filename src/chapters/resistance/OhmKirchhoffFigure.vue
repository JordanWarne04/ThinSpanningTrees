<script setup lang="ts">
/**
 * Small two-panel illustration introducing Ohm's law (left) and Kirchhoff's
 * current law / flow conservation (right), matching the unit triangle example.
 */
</script>

<template>
  <figure class="my-4">
    <div class="figure-label" aria-hidden="true">
      <span>FIG. 15</span>
      <span>OHM'S LAW AND CURRENT CONSERVATION</span>
    </div>
    <div
      class="mt-3 grid gap-6 sm:grid-cols-2"
      role="img"
      aria-label="Two panels. Left: Ohm's law on a single edge from u to v, where current
        equals conductance times the voltage drop. Right: Kirchhoff's current law at a
        middle vertex B, where incoming current of 1/3 equals outgoing current of 1/3."
    >
      <!-- Panel 1: Ohm's law -->
      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 260 132" class="block w-full" aria-hidden="true">
          <defs>
            <marker
              id="ok-arrow-accent" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#b8512c" />
            </marker>
          </defs>

          <line
            x1="60" y1="64" x2="192" y2="64"
            stroke="#b8512c" stroke-width="2.4"
            marker-end="url(#ok-arrow-accent)"
          />
          <text x="130" y="52" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="#b8512c">
            I = λ (φ_u - φ_v)
          </text>
          <text x="130" y="82" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">
            conductance λ
          </text>

          <circle cx="48" cy="64" r="11" fill="#fdf3ee" stroke="#b8512c" stroke-width="1.8" />
          <text x="48" y="68" text-anchor="middle" font-size="11" font-style="italic" fill="#292b28">u</text>
          <text x="48" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#b8512c">
            φ_u
          </text>

          <circle cx="212" cy="64" r="11" fill="#f7f6f2" stroke="#292b28" stroke-width="1.6" />
          <text x="212" y="68" text-anchor="middle" font-size="11" font-style="italic" fill="#292b28">v</text>
          <text x="212" y="92" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">
            φ_v
          </text>
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <span class="font-medium text-foreground">Ohm's law:</span>
          current flows from higher to lower voltage, proportional to the voltage drop
          and the edge's conductance.
        </p>
      </div>

      <!-- Panel 2: Kirchhoff's current law -->
      <div class="flex flex-col gap-2">
        <svg viewBox="0 0 260 132" class="block w-full" aria-hidden="true">
          <defs>
            <marker
              id="ok-arrow-dark" viewBox="0 0 10 10" refX="7" refY="5"
              markerWidth="5.5" markerHeight="5.5" orient="auto"
            >
              <path d="M0 1 L9 5 L0 9 z" fill="#292b28" />
            </marker>
          </defs>

          <line
            x1="44" y1="88" x2="115" y2="52"
            stroke="#292b28" stroke-width="2"
            marker-end="url(#ok-arrow-dark)"
          />
          <line
            x1="143" y1="52" x2="210" y2="85"
            stroke="#292b28" stroke-width="2"
            marker-end="url(#ok-arrow-dark)"
          />

          <text x="72" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="#292b28">
            1/3 in
          </text>
          <text x="188" y="59" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="#292b28">
            1/3 out
          </text>

          <circle cx="130" cy="44" r="11" fill="#f7f6f2" stroke="#292b28" stroke-width="1.8" />
          <text x="130" y="48" text-anchor="middle" font-size="11" font-weight="600" fill="#292b28">B</text>
          <text x="130" y="102" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="#6a6b63">
            net flow at B = 0
          </text>
        </svg>
        <p class="text-xs leading-relaxed text-muted-foreground">
          <span class="font-medium text-foreground">Kirchhoff's current law:</span>
          at any vertex without an external source or sink, total incoming current equals
          total outgoing current, just like a balanced circulation.
        </p>
      </div>
    </div>
  </figure>
</template>
