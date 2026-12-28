# @upstash/dsh-box

## 0.1.14

### Patch Changes

- Updated dependencies [d1804bf]
- Updated dependencies [004ed3b]
  - @upstash/box@0.8.4

## 0.1.13

### Patch Changes

- Updated dependencies [dc8d3a0]
  - @upstash/box@0.8.3

## 0.1.12

### Patch Changes

- Updated dependencies [3b4b24c]
  - @upstash/box@0.8.2

## 0.1.11

### Patch Changes

- Updated dependencies [87f2c45]
  - @upstash/box@0.8.1

## 0.1.10

### Patch Changes

- Updated dependencies [f459f66]
- Updated dependencies [170dd8b]
- Updated dependencies [3e845e1]
  - @upstash/box@0.8.0

## 0.1.9

### Patch Changes

- Updated dependencies [19ff023]
- Updated dependencies [e2d6d7a]
  - @upstash/box@0.7.10

## 0.1.8

### Patch Changes

- Updated dependencies [e636b20]
  - @upstash/box@0.7.9

## 0.1.7

### Patch Changes

- Updated dependencies [5d2619a]
- Updated dependencies [f12ace8]
  - @upstash/box@0.7.8

## 0.1.6

### Patch Changes

- Updated dependencies [77e75e5]
  - @upstash/box@0.7.7

## 0.1.5

### Patch Changes

- Updated dependencies [1a09289]
- Updated dependencies [1a09289]
- Updated dependencies [8fed971]
- Updated dependencies [1a09289]
  - @upstash/box@0.7.6

## 0.1.4

### Patch Changes

- Updated dependencies [063b99b]
  - @upstash/box@0.7.5

## 0.1.3

### Patch Changes

- Updated dependencies [7e6feb5]
  - @upstash/box@0.7.4

## 0.1.2

### Patch Changes

- Updated dependencies [9280c56]
  - @upstash/box@0.7.3

## 0.1.1

### Patch Changes

- Updated dependencies [7cbc6f2]
  - @upstash/box@0.7.2

## 0.1.0

### Minor Changes

- 1402bbd: Add `@upstash/dsh-box`, a DeepSeek Harness provider that runs the harness's
  subprocess seam inside a remote Upstash Box. The harness stays local; only the
  process world moves, so `dsh-bash-local` and anything else built on
  `ctx.subprocess` execute in the box without a fork.

  The package ships two plugins behind one bundle: `@upstash/dsh-box` owns the box
  lifecycle as `ctx.box`, and `@upstash/dsh-box/subprocess` implements the seam as
  `ctx.subprocess`. `dsh plugin add @upstash/dsh-box` mounts both, disabling the
  local provider first so a profile does not boot with two implementations of the
  same service.

  Covers `spawn`, `resolveExecutable`, bounded collect readers, tree-scoped
  termination, `inherit` output, and terminal sessions on a real PTY sized at
  creation. `inspectForeground()` resolves the foreground process group and
  `signalForeground()` delivers to that group rather than the session leader, so
  interrupting a running command leaves the shell alive. Spill files and a
  filesystem adapter are not implemented yet.

  Environment entries cross into the box only when a spawn asks for them
  explicitly, so host ambient values never reach a remote process implicitly, and
  a removal unsets the name in the child rather than blanking it.

  Requires the DeepSeek Harness seam at `0.1.1-rc.2`.
